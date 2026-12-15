# Accessibility review

The four combinations of English and Arabic with dark and light themes were scanned on all ten pages using axe-core 4.14.1 in Chromium. The 40 final scans reported no violations. See matrix.json and screenshots/accessibility. This does not certify conformance.

Initial label-content-name-mismatch reports concerned the language switch and the cart and wishlist counts. The visible labels now form part of the accessible names. Focus rings and field borders were strengthened. Cart readings during viewport changes were repeated after two frames to measure settled layout. The Arabic comparison selector and a long keyboard specification now wrap.

Tested flows include the skip link, drawer and mega menu dismissal, live search arrows, Tab and Shift+Tab, Space on a checkbox, Enter on a coupon, order completion and contact validation. See flows.json and results.json. Decorative repeats have empty alternatives. Form fields use labels, descriptions and inline errors. Reduced motion is handled by base.css.

Check manually with a real reader, physical device and text zoom. AA targets are 4.5 to 1 for ordinary text, 3 to 1 for large text and 3 to 1 for relevant control boundaries. Automated text checks do not cover every gradient, pointer or focus state.
