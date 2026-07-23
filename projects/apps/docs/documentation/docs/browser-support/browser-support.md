---
sidebar_position: 7
---

# Browser Support

ngx-layout follows Angular's browser support policy for the Angular major version
used by the project.

Angular 22 uses the web platform "widely available" Baseline. For reproducible
builds, this repository pins that Baseline to the Angular 22.0.0 release date:
2026-06-03.

Minimum supported browser versions for that Baseline are:

| Browser                         | Minimum version |
| ------------------------------- | --------------- |
| Chrome and Chrome for Android   | 119             |
| Edge                            | 119             |
| Firefox and Firefox for Android | 120             |
| Safari and Safari on iOS        | 17              |

The demo app's Browserslist configuration uses:

```text
baseline widely available on 2026-06-03
```
