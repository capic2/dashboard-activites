from __future__ import annotations

import re
import unicodedata
from pathlib import Path
import xml.etree.ElementTree as ET
from typing import Any

METRIC_XML_NAMES = {
    "speed": ("speed", "kph"),
    "rpm": ("cadence", None),
    "gear": ("calculated_gear", None),
    "lap": ("lap", None),
    "lap_time": ("laptime", None),
    "engine_temp": ("temp", None),
    "exhaust_temp": ("exhaust_temp", None),
    "heart_rate": ("hr", None),
    "datetime": ("datetime", None),
}
_COLOR = re.compile(r"^#[0-9a-fA-F]{6}$")
_XML_10_INVALID_CHARS = re.compile(r"[^\x09\x0A\x0D\x20-\uD7FF\uE000-\uFFFD\U00010000-\U0010FFFF]")
_VIDEO_ROLE = re.compile(r"[a-z0-9][a-z0-9_-]{0,47}")
_DEFAULT_PIP_ROLE = "arriere"
_WIDGET_VARIANTS = {
    "value",
    "gauge",
    "speedometer",
    "arc",
    "radial",
    "digital",
    "compass",
    "bar",
    "chart",
    "asi",
    "force_rose",
}
METRIC_LABELS = {
    "speed": "VITESSE",
    "rpm": "RÉGIME MOTEUR",
    "gear": "RAPPORT",
    "lap": "TOUR",
    "lap_time": "TEMPS AU TOUR",
    "engine_temp": "TEMP. MOTEUR",
    "exhaust_temp": "TEMP. ÉCHAPPEMENT",
    "heart_rate": "FRÉQUENCE CARDIAQUE",
    "g_force": "FORCE G",
    "datetime": "DATE ET HEURE",
}
METRIC_UNITS = {
    "speed": "km/h",
    "rpm": "tr/min",
    "engine_temp": "°C",
    "exhaust_temp": "°C",
    "heart_rate": "bpm",
}


def video_role_key(value: str) -> str:
    stem = Path(value).stem
    ascii_stem = unicodedata.normalize("NFKD", stem).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_stem.casefold()).strip("-")


def validate_overlay_layout(layout: list[dict[str, Any]]) -> list[dict[str, Any]]:
    if not isinstance(layout, list) or len(layout) > 16:
        raise ValueError("Le layout accepte au maximum 16 widgets")
    if not layout:
        raise ValueError("Le layout doit contenir au moins un widget")
    visible_pip_count = sum(
        1
        for item in layout
        if isinstance(item, dict) and item.get("type") == "pip" and item.get("visible") is not False
    )
    if visible_pip_count > 1:
        raise ValueError("Karting accepte un seul widget PiP visible")
    normalized = []
    seen: set[str] = set()
    for item in layout:
        if not isinstance(item, dict):
            raise ValueError("Widget de layout invalide")
        widget_id = str(item.get("id", ""))
        item_type = item.get("type", "widget")
        metric = str(item.get("metric", ""))
        if not re.fullmatch(r"[a-zA-Z0-9_-]{1,48}", widget_id) or widget_id in seen:
            raise ValueError("Identifiant de widget invalide")
        if not isinstance(item_type, str) or item_type not in {"widget", "text", "icon", "pip"}:
            raise ValueError("Type d’élément de layout invalide")
        variant = item.get("variant")
        is_force_rose = item_type == "widget" and variant == "force_rose"
        if item_type == "widget" and metric not in METRIC_XML_NAMES and not is_force_rose:
            raise ValueError("Mesure de télémétrie invalide")
        if is_force_rose:
            metric = "g_force"
        if item_type == "text" and not isinstance(item.get("content", ""), str):
            raise ValueError("Texte de layout invalide")
        if item_type == "icon" and not isinstance(item.get("icon", ""), str):
            raise ValueError("Icône de layout invalide")
        if item_type == "text" and _XML_10_INVALID_CHARS.search(item.get("content", "")[:500]):
            raise ValueError("Le texte contient un caractère interdit par XML 1.0")
        if item_type == "icon" and _XML_10_INVALID_CHARS.search(item.get("icon", "")[:48]):
            raise ValueError("L’icône contient un caractère interdit par XML 1.0")
        pip_action = item.get("action")
        if (
            item_type == "pip"
            and pip_action is not None
            and (not isinstance(pip_action, str) or pip_action != "switch_video")
        ):
            raise ValueError("Action vidéo intégrée invalide")
        pip_source = item.get("source")
        if (
            item_type == "pip"
            and pip_source is not None
            and (
                not isinstance(pip_source, str)
                or not (
                    pip_source
                    in {
                        "file:face",
                        "file:pilote",
                        "file:vol",
                        "youtube:face",
                        "youtube:pilote",
                        "youtube:vol",
                    }
                    or re.fullmatch(r"(?:file|youtube):role:[a-z0-9][a-z0-9_-]{0,47}", pip_source)
                    or re.fullmatch(r"youtube:[A-Za-z0-9_-]{11}", pip_source)
                    or (
                        not pip_source.startswith("file:role:")
                        and re.fullmatch(r"file:[^\x00-\x1f]{1,2048}", pip_source)
                    )
                )
            )
        ):
            raise ValueError("Source vidéo intégrée invalide pour Karting")
        seen.add(widget_id)
        x = _bounded_number(item.get("x"), 0, 1920, "position horizontale")
        y = _bounded_number(item.get("y"), 0, 1080, "position verticale")
        size = _bounded_number(item.get("size"), 8, 128, "taille")
        width = _bounded_number(item.get("width", max(180, size * 4)), 48, 900, "largeur")
        height = _bounded_number(item.get("height", size + 42), 24, 360, "hauteur")
        color = str(item.get("color", "#ffffff"))
        if not _COLOR.fullmatch(color):
            raise ValueError("Couleur de widget invalide")
        group_name = str(item.get("group_name", "")).strip()
        if len(group_name) > 64:
            raise ValueError("Nom de groupe trop long")
        parent_group_name = str(item.get("parent_group_name", "")).strip()
        if len(parent_group_name) > 64:
            raise ValueError("Nom de groupe parent trop long")
        name = str(item.get("name", "")).strip()
        if len(name) > 100:
            raise ValueError("Nom de widget trop long")
        text_align = item.get("text_align", "left")
        if not isinstance(text_align, str) or text_align not in {"left", "center", "right"}:
            raise ValueError("Alignement du texte invalide")
        common = {
            "type": item_type,
            "id": widget_id,
            "x": x,
            "y": y,
            "size": size,
            "width": width,
            "height": height,
            "color": color.upper(),
            "visible": item.get("visible", True) is not False,
            "background": item.get("background", True) is not False,
            "text_align": text_align,
            "name": name or None,
            "group_name": group_name or None,
            "parent_group_name": parent_group_name or None,
        }
        if item_type == "widget":
            common.update(
                {
                    "metric": metric,
                    "show_label": item.get("show_label", True) is not False,
                    "show_unit": item.get("show_unit", True) is not False,
                    "variant": (
                        variant
                        if isinstance(variant, str) and variant in _WIDGET_VARIANTS
                        else "value"
                    ),
                    "value_prefix": str(item.get("value_prefix", ""))[:64],
                    "value_align": (
                        item.get("value_align")
                        if isinstance(item.get("value_align"), str)
                        and item["value_align"] in {"left", "center", "right"}
                        else text_align
                    ),
                    "click_action": (
                        item.get("click_action")
                        if item.get("click_action") is None
                        or isinstance(item.get("click_action"), str)
                        and item["click_action"] in {"none", "cycle_metric"}
                        else None
                    ),
                    "long_press_action": (
                        item.get("long_press_action")
                        if item.get("long_press_action") is None
                        or isinstance(item.get("long_press_action"), str)
                        and item["long_press_action"] in {"none", "cycle_metric"}
                        else None
                    ),
                }
            )
        elif item_type == "text":
            common.update(
                {
                    "content": item.get("content", "")[:500],
                    "text_align": item.get("text_align", "left"),
                }
            )
        elif item_type == "icon":
            common["icon"] = item.get("icon", "mountain")[:48]
        else:
            pip_source = pip_source or f"file:role:{_DEFAULT_PIP_ROLE}"
            if pip_source in {"file:vol", "youtube:vol"}:
                source_kind = pip_source.split(":", 1)[0]
                pip_source = f"{source_kind}:role:{_DEFAULT_PIP_ROLE}"
            if (
                pip_source.startswith("file:")
                and pip_source
                not in {
                    "file:face",
                    "file:pilote",
                    "file:vol",
                }
                and not pip_source.startswith("file:role:")
            ):
                role = video_role_key(pip_source.removeprefix("file:"))
                if not _VIDEO_ROLE.fullmatch(role):
                    raise ValueError("Rôle vidéo intégré invalide")
                pip_source = f"file:role:{role}"
            common.update(
                {
                    "action": "switch_video",
                    "source": pip_source,
                    "apply_offset": item.get("apply_offset", True) is not False,
                }
            )
        normalized.append(common)
    if normalized and not any(item["visible"] for item in normalized):
        raise ValueError("Le layout doit garder au moins un widget visible")
    return normalized


def _bounded_number(value: Any, minimum: float, maximum: float, label: str) -> int:
    if isinstance(value, bool):
        raise ValueError(f"{label.capitalize()} invalide")
    try:
        number = float(value)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"{label.capitalize()} invalide") from exc
    if not minimum <= number <= maximum:
        raise ValueError(f"{label.capitalize()} hors limites")
    return round(number)


def overlay_layout_xml(layout: list[dict[str, Any]]) -> bytes:
    root = ET.Element("layout")
    for item in validate_overlay_layout(layout):
        if not item["visible"]:
            continue
        if item["type"] != "widget":
            if item["type"] == "text":
                ET.SubElement(
                    root,
                    "component",
                    {
                        "type": "text",
                        "x": str(item["x"]),
                        "y": str(item["y"]),
                        "size": str(item["size"]),
                        "rgb": ",".join(
                            str(int(item["color"][index : index + 2], 16)) for index in (1, 3, 5)
                        ),
                        "align": item["text_align"],
                        "name": f"text_{item['id']}",
                    },
                ).text = item["content"]
            elif item["type"] == "icon":
                ET.SubElement(
                    root,
                    "component",
                    {
                        "type": "text",
                        "x": str(item["x"]),
                        "y": str(item["y"]),
                        "size": str(item["size"]),
                        "name": f"icon_{item['id']}",
                    },
                ).text = item["icon"]
            continue
        metric, units = METRIC_XML_NAMES.get(item["metric"], (None, None))
        if item["variant"] == "force_rose":
            widget_x = min(item["x"], 1920 - item["width"])
            widget_y = min(item["y"], 1080 - item["height"])
            parent = root
            content_x = widget_x
            content_y = widget_y
            if item["background"]:
                parent = ET.SubElement(
                    root,
                    "frame",
                    {
                        "x": str(widget_x),
                        "y": str(widget_y),
                        "width": str(item["width"]),
                        "height": str(item["height"]),
                        "cr": "12",
                        "bg": "7,9,8,205",
                        "outline": "200,240,100,170",
                        "name": f"frame_{item['id']}",
                    },
                )
                content_x = 0
                content_y = 0
            label_height = (
                min(
                    max(10, round(item["size"] * 0.28)),
                    max(1, item["height"] // 3),
                )
                if item["show_label"]
                else 0
            )
            size = min(item["width"], max(1, item["height"] - label_height))
            if item["show_label"]:
                ET.SubElement(
                    parent,
                    "component",
                    {
                        "type": "text",
                        "x": str(content_x),
                        "y": str(content_y),
                        "size": str(label_height),
                        "rgb": "212,223,202",
                        "align": item["text_align"],
                        "name": f"label_{item['id']}",
                    },
                ).text = (
                    item.get("name") or METRIC_LABELS["g_force"]
                )
            x = content_x + max(0, (item["width"] - size) // 2)
            y = content_y + label_height + max(0, (item["height"] - label_height - size) // 2)
            ET.SubElement(
                parent,
                "component",
                {
                    "type": "gforce_circle",
                    "x": str(x),
                    "y": str(y),
                    "size": str(size),
                    "max_g": "3",
                },
            )
            continue
        if metric is None:
            raise ValueError("Mesure de télémétrie invalide")
        if item["metric"] == "lap_time":
            metric = "laptime_str"
        rgb = ",".join(str(int(item["color"][index : index + 2], 16)) for index in (1, 3, 5))
        widget_width = item["width"]
        parent = root
        x = min(item["x"], 1920 - widget_width)
        y = min(item["y"], 1080 - item["height"])
        if item["background"]:
            parent = ET.SubElement(
                root,
                "frame",
                {
                    "x": str(x),
                    "y": str(y),
                    "width": str(widget_width),
                    "height": str(item["height"]),
                    "cr": "12",
                    "bg": "7,9,8,205",
                    "outline": "200,240,100,170",
                    "name": f"frame_{item['id']}",
                },
            )
            x = 10
            y = 5
        if item["variant"] in {"gauge", "speedometer", "asi"} and item["metric"] == "speed":
            gauge_size = min(item["width"], item["height"])
            ET.SubElement(
                parent,
                "component",
                {
                    "type": "msi",
                    "metric": "speed",
                    "textsize": str(max(10, round(item["size"] * 0.3))),
                    "needle": "1",
                    "units": "kph",
                    "size": str(gauge_size),
                    "end": "240",
                    "yellow": "200",
                    "green": "150",
                    "x": str(x),
                    "y": str(y),
                    "name": f"gauge_{item['id']}",
                },
            )
            continue
        if item["variant"] in {"gauge", "bar"} and item["metric"] == "rpm":
            ET.SubElement(
                parent,
                "component",
                {
                    "type": "rpm_bar",
                    "x": str(x),
                    "y": str(y),
                    "width": str(item["width"]),
                    "height": str(min(item["height"], 80)),
                    "segments": "17",
                    "segment_width": "8",
                    "segment_spacing": "2",
                    "max_rpm": "16000",
                    "size": str(max(10, round(item["size"] * 0.35))),
                    "show_label": "true" if item["show_label"] else "false",
                    "name": f"gauge_{item['id']}",
                },
            )
            continue
        if item["show_label"]:
            ET.SubElement(
                parent,
                "component",
                {
                    "type": "text",
                    "x": str(x),
                    "y": str(y),
                    "size": str(max(10, round(item["size"] * 0.28))),
                    "rgb": "212,223,202",
                    "align": item["text_align"],
                    "name": f"label_{item['id']}",
                },
            ).text = (
                item.get("name") or METRIC_LABELS[item["metric"]]
            )
        if item["metric"] == "datetime":
            ET.SubElement(
                parent,
                "component",
                {
                    "type": "datetime",
                    "format": "%d/%m/%Y %H:%M:%S",
                    "size": str(item["size"]),
                    "x": str(x),
                    "align": item["text_align"],
                    "y": str(
                        y
                        + max(
                            8,
                            round(item["size"] * (0.55 if item["show_label"] else 0.1)),
                        )
                    ),
                    "name": f"karting_{item['id']}",
                    "rgb": rgb,
                },
            )
            continue
        attributes = {
            "type": "metric",
            "metric": metric,
            "dp": "1" if item["metric"] == "lap_time" else "0",
            "size": str(item["size"]),
            "x": str(x),
            "y": str(y + max(8, round(item["size"] * (0.55 if item["show_label"] else 0.1)))),
            "align": item["text_align"],
            "name": f"karting_{item['id']}",
            "rgb": rgb,
        }
        if units and item["show_unit"]:
            attributes["units"] = units
        ET.SubElement(parent, "component", attributes)
        unit = METRIC_UNITS.get(item["metric"])
        if unit and item["show_unit"]:
            ET.SubElement(
                parent,
                "component",
                {
                    "type": "text",
                    "x": str(x + max(58, round(item["size"] * 2.8))),
                    "y": str(
                        y + max(8, round(item["size"] * (0.55 if item["show_label"] else 0.1)))
                    ),
                    "size": str(max(10, round(item["size"] * 0.38))),
                    "rgb": rgb,
                    "align": item["text_align"],
                    "name": f"unit_{item['id']}",
                },
            ).text = unit
    return ET.tostring(root, encoding="utf-8", xml_declaration=True)
