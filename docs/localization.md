# Localization and Responsive UI

## Scope

The browser application supports English (`en`) and Bangla (`bn`) through a
single language context. The selected language applies to the public home page,
About page, citizen portal, Shomaj community experience, admin navigation, and
admin dashboard. Service and content records use their available Bangla fields
when the Bangla interface is selected.

## Architecture

| Concern | Implementation |
| --- | --- |
| Language state | `frontend/src/components/common/LanguageContext.tsx` |
| Translation function | `t(key, variables?)` |
| Persistent preference | Browser `localStorage` key `app-language` |
| Document language | `<html lang="en">` or `<html lang="bn">` |
| Global typeface selection | `frontend/src/index.css` |

The context owns the English and Bangla translation dictionaries. Components
must use `useLanguage()` and `t()` for static UI text instead of embedding
English or Bangla literals in JSX.

```text
Language selector
      |
      v
LanguageContext.setLanguage()
      |-- persists app-language
      |-- updates <html lang>
      v
Components re-render with t(key)
```

## Dynamic content

Database records are not machine-translated at runtime. Where the API provides
both values, the component should select the localized field:

```ts
const title = language === 'bn' ? item.title_bn || item.title_en : item.title_en;
```

This preserves authoritative user/admin-authored Bangla content and provides an
English fallback when a Bangla field has not been supplied.

## Responsive and overflow rules

Bangla text can occupy more horizontal space than its English equivalent. The
global stylesheet therefore applies safe wrapping and shrink rules to flexible
content. Components must additionally follow these rules:

1. Use `minmax(0, …)` or `min-width: 0` in flexible grid/flex children.
2. Use `flex-wrap: wrap` for action groups and filter rows.
3. Use `overflow-x: auto` only for dense data tables; do not clip important
   content.
4. Keep popovers, drawers, and modal panels within `100vw` with a viewport
   margin on small screens.
5. Prefer short translated labels for buttons. Long explanations belong in
   supporting text, not action controls.
6. Test both languages at narrow phone widths, tablet widths, and desktop.

## Adding a translation

1. Add the same key to both `en` and `bn` dictionaries in `LanguageContext.tsx`.
2. Use the key through `t('namespace.key')` in the component.
3. For variables, use named placeholders such as `{count}` and call
   `t('key', { count })`.
4. Run `npx vite build` from `frontend/`.
5. Check English and Bangla at 320px, 768px, and desktop widths.

Do not store language preference in the backend unless a future requirement
needs cross-device profile synchronization.
