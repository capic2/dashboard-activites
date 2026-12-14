# Theming

Import `@dashboard-parapente/design-system/themes.css` once in the application entry point, then set the activity on the document root:

```ts
import '@dashboard-parapente/design-system/themes.css';

document.documentElement.dataset.activityTheme = 'parapente';
```

Use `karting` for the dark karting palette. The parapente palette follows the existing `.dark` class for its light and dark modes. Shared components use the `--ds-*` semantic tokens, so app-specific surfaces can use the same palette without coupling to a brand color.
