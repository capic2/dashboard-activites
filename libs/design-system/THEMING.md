# Theming

The design system is the single source of truth for theme palettes. Import `@dashboard-parapente/design-system/themes.css` once in each application entry point, then set the activity on the document root:

```ts
import '@dashboard-parapente/design-system/themes.css';

document.documentElement.dataset.activityTheme = 'parapente';
```

Use `karting` for the karting palette. The parapente palette follows the existing `.dark` class for its light and dark modes. Shared components and `activity-ui` styles consume the same `--ds-*` semantic tokens; `activity-ui` does not define a second palette. Theme selectors can also scope to nested elements, which allows multiple themes to be previewed side by side.
