# Changelog

## [0.9.13](https://github.com/rak200/ui/compare/0.9.12...0.9.13) (2026-12-31)


### Features

* **button,menu:** a button can hold ten effects that loop, flood it, or follow the pointer ([#622](https://github.com/rak200/ui/issues/622)) ([2d6de8a](https://github.com/rak200/ui/commit/2d6de8a960e0d645adf94c680ed2ace0b7b5122d))
* **button,menu:** a button can hold ten more effects while the pointer rests on it ([#621](https://github.com/rak200/ui/issues/621)) ([4bbad3f](https://github.com/rak200/ui/commit/4bbad3f2be0dee94678b02cadeb33a09218577b9))
* **button,menu:** a button can hold twelve effects for as long as the focus stays ([#624](https://github.com/rak200/ui/issues/624)) ([fe393c3](https://github.com/rak200/ui/commit/fe393c3b62dd3363e6ead0b78007df2a1b581d61))
* **button,menu:** a button can loop six effects at the focus, and hold three lit from its middle ([#627](https://github.com/rak200/ui/issues/627)) ([1c3763d](https://github.com/rak200/ui/commit/1c3763db01e497ceb6617cdcdd601b37d4be9e63))
* **button,menu:** a button can play eleven effects as the focus arrives on it ([#623](https://github.com/rak200/ui/issues/623)) ([be42505](https://github.com/rak200/ui/commit/be4250525a079a4569a3ff9eaeb17cf4a332838f))
* **button,menu:** a press can play twelve more effects, named by a choice or a theme's taste ([#611](https://github.com/rak200/ui/issues/611)) ([c72451b](https://github.com/rak200/ui/commit/c72451bcd3c543bd1e098d0b1498e6cbdcef7b41))
* **button,menu:** a press can split the button, or throw sparks, beams, confetti or fragments ([#615](https://github.com/rak200/ui/issues/615)) ([9633274](https://github.com/rak200/ui/commit/96332741be604a490aee56da0b599559f8c66def))
* **button,menu:** the focus ring can be drawn ten more ways ([#628](https://github.com/rak200/ui/issues/628)) ([2bfd9e8](https://github.com/rak200/ui/commit/2bfd9e86be91f5e963178607079b53a9cb0c8581))
* **button,menu:** the pointer's arrival can play twelve effects, by a choice or a theme's taste ([#616](https://github.com/rak200/ui/issues/616)) ([40c9d55](https://github.com/rak200/ui/commit/40c9d5565c46d0a53a91e0e9560caf8a069b27cb))


### Bug Fixes

* **button,checkbox,radio:** the edge's light shows on what the accent or the danger fills ([#626](https://github.com/rak200/ui/issues/626)) ([40ee57d](https://github.com/rak200/ui/commit/40ee57db533a97f79ec8df7624652c5ccd7a648b))
* **button,menu,input,select,checkbox,radio:** a raise and a sunk shadow show on a dark page ([#632](https://github.com/rak200/ui/issues/632)) ([6886b60](https://github.com/rak200/ui/commit/6886b609e091f1082b2b71e8fbeb0972b7b03aa2))
* **button,menu:** a tap near the edge is no longer lost while the press lets go ([#614](https://github.com/rak200/ui/issues/614)) ([8f08b63](https://github.com/rak200/ui/commit/8f08b635d44f0da3dc5ded501902fec76414b8f6))
* **button,menu:** the light held inside the edge is whole, over a theme's lift and over the flood ([#625](https://github.com/rak200/ui/issues/625)) ([9365489](https://github.com/rak200/ui/commit/936548962767f5852365bc7e7aa6b200c3ce7a9e))
* **button:** a light shows on a button filled with the accent, a primary or a danger one ([#618](https://github.com/rak200/ui/issues/618)) ([eaf164e](https://github.com/rak200/ui/commit/eaf164ea991b9c93d3773ebd54dd468479a9c2b6))
* **button:** the focus ring shows on a pressed and on a current button in forced colours ([#630](https://github.com/rak200/ui/issues/630)) ([8b41d03](https://github.com/rak200/ui/commit/8b41d03fd8b2826194b611bac8f5bc5b96f96b45))
* **button:** what a danger button throws past its edge is in the danger, not the accent ([#617](https://github.com/rak200/ui/issues/617)) ([58fe77d](https://github.com/rak200/ui/commit/58fe77df069a357715e59908239d84c238f0bb0e))
* **effects:** a press near the edge of a link or a menu's trigger is no longer lost ([#606](https://github.com/rak200/ui/issues/606)) ([993efcb](https://github.com/rak200/ui/commit/993efcbdce452f7c50f0d1eb0c9e2bac93b6636d))
* every component is drawn whole on a page whose policy refuses inline styles ([#612](https://github.com/rak200/ui/issues/612)) ([ba74e26](https://github.com/rak200/ui/commit/ba74e266eb95a6dda03d82f1aaf3355d0c540502))
* **menu:** a submenu's trigger takes no move under the pointer and no border at the focus ([#629](https://github.com/rak200/ui/issues/629)) ([002db6b](https://github.com/rak200/ui/commit/002db6b0b4255f6b8f17bd8d37141c5d9836c2b7))
* **theme:** Glass draws no second line under the top edge of a button ([#631](https://github.com/rak200/ui/issues/631)) ([517ce3e](https://github.com/rak200/ui/commit/517ce3e912c167e85705e6186d6c41b5f640bc27))


### Performance Improvements

* **effects:** a component reads each moment's choice once, and its effects ask for what it read ([#603](https://github.com/rak200/ui/issues/603)) ([c538a37](https://github.com/rak200/ui/commit/c538a37a101bd5174d86cd3717afdb174b31a5cb))

## [0.9.12](https://github.com/rak200/ui/compare/0.9.11...0.9.12) (2026-12-25)


### Bug Fixes

* an error keeps its red under the pointer ([#597](https://github.com/rak200/ui/issues/597)) ([1ebc1de](https://github.com/rak200/ui/commit/1ebc1de480557f61707cdf179da9abbd382cbbcb))
* **effects:** an effect takes one colour on a button, a field, a card and a toast ([#596](https://github.com/rak200/ui/issues/596)) ([7b5b0a7](https://github.com/rak200/ui/commit/7b5b0a7c7aa11551aec203cd0f5c20d41a8aff63))
* **effects:** the light under the pointer shows on a field and a toast in the light scheme ([#595](https://github.com/rak200/ui/issues/595)) ([7284454](https://github.com/rak200/ui/commit/7284454c9b5bec8e465b37facc0dcb8d5e11e1db))
* **menu:** a context menu says which side of its point it opened on, and folds toward it ([#587](https://github.com/rak200/ui/issues/587)) ([71dbb6a](https://github.com/rak200/ui/commit/71dbb6acfa3cab63eb4b1c108f427539fc2f7712))
* **menu:** data-side names the side a scroll turned the panel to, at that scroll and not the next ([#586](https://github.com/rak200/ui/issues/586)) ([34be843](https://github.com/rak200/ui/commit/34be8437fd5337ddca39f0f2af917e112931bf09))
* nothing a menu, popover, tip, toast or select's list covers lights as the pointer nears it ([#582](https://github.com/rak200/ui/issues/582)) ([9cfcb96](https://github.com/rak200/ui/commit/9cfcb96991459a35a2c672a7d58784d23776d650))
* **theme:** under Glass a toast's shadow stays as it rests under the pointer ([#591](https://github.com/rak200/ui/issues/591)) ([27555d1](https://github.com/rak200/ui/commit/27555d18ffdd6ed2414722c0593dde36dd85682f))
* **toast:** a raised toast is lit from under it in the dark scheme, as a button is ([#592](https://github.com/rak200/ui/issues/592)) ([85fd6b4](https://github.com/rak200/ui/commit/85fd6b4b407eeada7c1f062efbc58564c43974c3))

## [0.9.11](https://github.com/rak200/ui/compare/0.9.10...0.9.11) (2026-12-22)


### Features

* **dialog:** the panel can come into focus and go out of it, and under Glass it does ([#573](https://github.com/rak200/ui/issues/573)) ([5d2f7eb](https://github.com/rak200/ui/commit/5d2f7eb6ae41dddd83fd1cc8fe13d14ef227a2df))


### Bug Fixes

* **dialog:** the focus starts on the first control, or where you mark it, in every engine ([#581](https://github.com/rak200/ui/issues/581)) ([0c9b93c](https://github.com/rak200/ui/commit/0c9b93c5ce073b56159c3510c3ef21460dd11252))
* nothing behind a modal dialog lights as the pointer nears it ([#576](https://github.com/rak200/ui/issues/576)) ([8ef2533](https://github.com/rak200/ui/commit/8ef2533a706fd4cb58d6c813b6f14050339ce449))
* **theme:** Glass no longer casts a shadow away from the pointer, which drew the eye ([#572](https://github.com/rak200/ui/issues/572)) ([930841d](https://github.com/rak200/ui/commit/930841d7de1e313fce59014cb52be7b390d1a05a))

## [0.9.10](https://github.com/rak200/ui/compare/0.9.9...0.9.10) (2026-12-16)


### Bug Fixes

* **tabs:** the selected tab's foot stays whole over a lit tab beside it ([#569](https://github.com/rak200/ui/issues/569)) ([c4e2e73](https://github.com/rak200/ui/commit/c4e2e731ff67caa6a9fe8832eea82963373f846c))

## [0.9.9](https://github.com/rak200/ui/compare/0.9.8...0.9.9) (2026-12-10)


### Features

* **avatar:** &lt;ui-avatar&gt;, the host's picture, and the initials of a name where it fails ([#550](https://github.com/rak200/ui/issues/550)) ([2963606](https://github.com/rak200/ui/commit/29636064cccfffa108e99831f459c40221ad9011))
* **button:** an href and a current on &lt;ui-button&gt;, a link drawn as the button ([#556](https://github.com/rak200/ui/issues/556)) ([ce88786](https://github.com/rak200/ui/commit/ce88786c4c167986274728031ded31dbfc0afbda))
* **file:** &lt;ui-file&gt;, the platform's file input, and the files it holds, each taken out ([#548](https://github.com/rak200/ui/issues/548)) ([5b7d708](https://github.com/rak200/ui/commit/5b7d708104b3eb6c45116f00f4c39b0bd9e659b2))
* **pagination:** &lt;ui-pagination&gt;, the pages as the library's buttons, and the page asked for ([#557](https://github.com/rak200/ui/issues/557)) ([a192b40](https://github.com/rak200/ui/commit/a192b40bed0144f6c25bc403515e2cd01d1474cd))
* **skeleton:** &lt;ui-skeleton&gt;, the shape of what is loading, hidden from the tree ([#549](https://github.com/rak200/ui/issues/549)) ([e88df06](https://github.com/rak200/ui/commit/e88df068cdc3e928fd625c71ba21d00fb4d03bc0))
* **slider:** &lt;ui-slider&gt;, the platform's range, its value settled before it is drawn ([#546](https://github.com/rak200/ui/issues/546)) ([13589c7](https://github.com/rak200/ui/commit/13589c70d4ac6d39babc011c6e2436ae67dd1aec))
* **stepper:** &lt;ui-stepper&gt;, the host's steps in a list, each step's state said in words ([#551](https://github.com/rak200/ui/issues/551)) ([445e7d9](https://github.com/rak200/ui/commit/445e7d9300e42c811d53de7731d90943857e06c5))

## [0.9.8](https://github.com/rak200/ui/compare/0.9.7...0.9.8) (2026-12-01)


### Features

* **accordion:** &lt;ui-accordion&gt; and &lt;ui-accordion-item&gt;, the APG's accordion drawn as a menu ([#539](https://github.com/rak200/ui/issues/539)) ([5185268](https://github.com/rak200/ui/commit/51852689b3ba434fb0460cafd6347fa885436492))
* **alert:** &lt;ui-alert&gt; and &lt;ui-badge&gt;, the toast's variants in the page's flow, and a word ([#541](https://github.com/rak200/ui/issues/541)) ([78e472d](https://github.com/rak200/ui/commit/78e472dc14444e54142b630d27fc93030b60b21f))
* **breadcrumb:** &lt;ui-breadcrumb&gt;, the host's links in a list, and separators no reader hears ([#544](https://github.com/rak200/ui/issues/544)) ([f2b4d55](https://github.com/rak200/ui/commit/f2b4d55dace0b8553fd62a2024078016769428a6))
* **popover:** &lt;ui-popover&gt;, the menu's arrangement round any content, a disclosure or a dialog ([#545](https://github.com/rak200/ui/issues/545)) ([50384bc](https://github.com/rak200/ui/commit/50384bc767168ba891a4d64d6c560284f4ce74bb))
* **tabs:** &lt;ui-tabs&gt;, the APG's tabs over the host's, each panel in a room of its own ([#543](https://github.com/rak200/ui/issues/543)) ([f8f7a39](https://github.com/rak200/ui/commit/f8f7a397bdcfa3b3be880b36fe7af52830591e31))

## [0.9.7](https://github.com/rak200/ui/compare/0.9.6...0.9.7) (2026-11-29)


### Features

* **button:** a busy &lt;ui-button&gt;, which refuses a press, keeps its stop and draws the ring ([#538](https://github.com/rak200/ui/issues/538)) ([f135d02](https://github.com/rak200/ui/commit/f135d02e2e5eeaca181c830a901242441cbbe5df))
* **progress:** &lt;ui-progress&gt; and &lt;ui-meter&gt;, the platform's elements with a fill of their own ([#536](https://github.com/rak200/ui/issues/536)) ([3ffe209](https://github.com/rak200/ui/commit/3ffe209e0018e543271f852c066e1e93b230e3ef))

## [0.9.6](https://github.com/rak200/ui/compare/0.9.5...0.9.6) (2026-11-28)


### Bug Fixes

* **menu:** a context menu's point in the top layer, which a card's lift no longer moves ([#505](https://github.com/rak200/ui/issues/505)) ([186f747](https://github.com/rak200/ui/commit/186f747a66cc031f1f9128776acfc3c619eb9bde))

## [0.9.5](https://github.com/rak200/ui/compare/0.9.4...0.9.5) (2026-11-28)


### Features

* **button-group:** buttons joined from outside, named together, and a toolbar's one tab stop ([#481](https://github.com/rak200/ui/issues/481)) ([6d75063](https://github.com/rak200/ui/commit/6d7506386d693e90fdba6b696edb755e806e329a))
* **button:** a danger variant, a primary drawn in the danger with four names of its own ([#478](https://github.com/rak200/ui/issues/478)) ([827f449](https://github.com/rak200/ui/commit/827f44993cad85fc44290c506ddc943402d05ddf))
* **button:** a toggle, pressed on its own button and turned by a click, drawn in the selected names ([#479](https://github.com/rak200/ui/issues/479)) ([7829952](https://github.com/rak200/ui/commit/7829952d888414a287d31c7b9759653739ac5e5d))
* **button:** aria-disabled, drawn and refused as a disabled button, and still reached by the keys ([#480](https://github.com/rak200/ui/issues/480)) ([08f717e](https://github.com/rak200/ui/commit/08f717e6196b1dc72f102e67a74a4a108c9b5376))
* **card:** opened where it is clicked, by the link the host marks, spread over the card ([#493](https://github.com/rak200/ui/issues/493)) ([683bdac](https://github.com/rak200/ui/commit/683bdac139ebfd6addbe4546cc67b1a2149c1dba))
* **checkbox:** a help on the checkbox and the switch, announced after an error as a field's is ([4240ba3](https://github.com/rak200/ui/commit/4240ba38bdba429ce8e18c4754c6a5ed8d20a925))
* **dialog:** an alert, role="alertdialog" on the dialog for a choice the reader has to make ([#487](https://github.com/rak200/ui/issues/487)) ([db9dd90](https://github.com/rak200/ui/commit/db9dd9091c30550c66c5f7d212f0d20afeffd294))
* **dialog:** closed by its form, with the value of the button that sent it as its returnValue ([#486](https://github.com/rak200/ui/issues/486)) ([065aae8](https://github.com/rak200/ui/commit/065aae81ba09368bd370aae6f0fa921db8f1d534))
* **dialog:** opened from markup, --show and --close from any button aimed at it with commandfor ([#485](https://github.com/rak200/ui/issues/485)) ([9476bb1](https://github.com/rak200/ui/commit/9476bb101602384e3bc97edf29a2d131c36e1b6b))
* **icon:** directional, a glyph that points one way turned where the text runs right to left ([#482](https://github.com/rak200/ui/issues/482)) ([544a49e](https://github.com/rak200/ui/commit/544a49e2df93b71982314cec1c543d027d65c9e8))
* **input:** a button of the page's at the box's end, named by itself and reached by Tab after it ([#476](https://github.com/rak200/ui/issues/476)) ([c77e5f9](https://github.com/rak200/ui/commit/c77e5f93516cbc13adf68c240e497a8142efd9ed))
* **input:** a clear button, the password shown, and a count, each drawn where its label names it ([4240ba3](https://github.com/rak200/ui/commit/4240ba38bdba429ce8e18c4754c6a5ed8d20a925))
* **input:** a prefix and a suffix, text or a glyph drawn in the box over the control's padding ([4240ba3](https://github.com/rak200/ui/commit/4240ba38bdba429ce8e18c4754c6a5ed8d20a925))
* **input:** a textarea grows with its text, from its rows to the height the page caps it at ([4240ba3](https://github.com/rak200/ui/commit/4240ba38bdba429ce8e18c4754c6a5ed8d20a925))
* **input:** suggestions, written as a select's choices and offered as the platform's own list ([#477](https://github.com/rak200/ui/issues/477)) ([a83ac02](https://github.com/rak200/ui/commit/a83ac02f7a0bfea5c387db64c169c55e9d28a03b))
* **menu:** a context menu, opened at the pointer and by the menu key or Shift+F10 ([#501](https://github.com/rak200/ui/issues/501)) ([826dcca](https://github.com/rak200/ui/commit/826dcca3d8f38bded1e228e5ef4c09af03910d87))
* **menu:** a shortcut and a description on an item, drawn by rules the menu adopts ([#499](https://github.com/rak200/ui/issues/499)) ([2cad967](https://github.com/rak200/ui/commit/2cad96768f54c4c6a7e884164c5a52e9aba5c03f))
* **menu:** align="end", the panel hung from the trigger's trailing edge where the host asks ([#497](https://github.com/rak200/ui/issues/497)) ([9b5e357](https://github.com/rak200/ui/commit/9b5e357322dc1893959c6fed6c3fc60e09c88270))
* **menu:** items that tick, and sections named by a heading, in the host's tree ([#498](https://github.com/rak200/ui/issues/498)) ([ec8c699](https://github.com/rak200/ui/commit/ec8c6996647c1cc45f2dee90002891d66f23e297))
* **menu:** submenus, a ui-menu written in another, opened beside its trigger ([#500](https://github.com/rak200/ui/issues/500)) ([3506d23](https://github.com/rak200/ui/commit/3506d239cc2333525d1806d06415e8e8c5116f99))
* **radio:** choices drawn as cards, joined as a group's buttons, each with a description ([#496](https://github.com/rak200/ui/issues/496)) ([e561d18](https://github.com/rak200/ui/commit/e561d181beb01fa9abba83bf880d70c2416d2ff8))
* **select:** a placeholder, the platform's own first choice with no value, which required refuses ([4240ba3](https://github.com/rak200/ui/commit/4240ba38bdba429ce8e18c4754c6a5ed8d20a925))
* **table:** a header that sticks to a box given a height, and a first column under sticky-column ([#495](https://github.com/rak200/ui/issues/495)) ([dff0fc6](https://github.com/rak200/ui/commit/dff0fc624f93bd7cea5fb5190a6c92a400a93553))
* **table:** numeric columns, end-aligned in tabular figures, for the cells the host marks ([#494](https://github.com/rak200/ui/issues/494)) ([4fa1622](https://github.com/rak200/ui/commit/4fa162285cbfe727a654cfafa9e1e7fcaf0aef09))
* **toast:** a heading above the message, read with it in the region the variant chooses ([#488](https://github.com/rak200/ui/issues/488)) ([eea0710](https://github.com/rak200/ui/commit/eea0710eba34c01cf6dc02ac4a44c4c23b0abe60))
* **toast:** an action, a button the host writes, on a toast that then never expires ([#489](https://github.com/rak200/ui/issues/489)) ([4069d95](https://github.com/rak200/ui/commit/4069d95b038b144271116708dfa0e345f0bf73e3))
* **tooltip:** a side of its own for the tip, below its trigger or beside it, in an island too ([#483](https://github.com/rak200/ui/issues/483)) ([eed9d67](https://github.com/rak200/ui/commit/eed9d6784ae33c0265fd690284143b1b31eea30b))
* **tooltip:** an arrow on the tip, pointing at its trigger's middle from the side it landed on ([#484](https://github.com/rak200/ui/issues/484)) ([4767fa6](https://github.com/rak200/ui/commit/4767fa664300ed1c1e4d9ed916a8e3184641013b))

## [0.9.4](https://github.com/rak200/ui/compare/0.9.3...0.9.4) (2026-11-20)


### Features

* **console:** diagnose(), everything the components can tell is wrong, said when a page asks ([#433](https://github.com/rak200/ui/issues/433)) ([4dc4d6d](https://github.com/rak200/ui/commit/4dc4d6d159f4f7960470a20d4a6d4a220f50740b))
* **console:** every line the package says, once a cause, with its code and link, and data-ui-quiet ([#429](https://github.com/rak200/ui/issues/429)) ([c8a8109](https://github.com/rak200/ui/commit/c8a81094ab17ac251b546a93ffbefaf639966053))
* **console:** the lines that speak always, and data-ui-quiet on any region ([#431](https://github.com/rak200/ui/issues/431)) ([4af1c08](https://github.com/rak200/ui/commit/4af1c08d8e79f525301ddf9fe76fa428f04a0948))
* **motion:** a component reads a choice of its own first, which reaches nothing it holds ([#405](https://github.com/rak200/ui/issues/405)) ([00d4d47](https://github.com/rak200/ui/commit/00d4d474e00d517274eea5d384e5117233d38e60))
* **tooltip:** a tooltip written inside a button or a link describes it, as on a menu's item ([#409](https://github.com/rak200/ui/issues/409)) ([b0bf41a](https://github.com/rak200/ui/commit/b0bf41ac70e5b5a0adcc157bcec82c248a3a9c07))


### Bug Fixes

* a light that follows the pointer comes in as the pointer nears, as it goes as it leaves ([#406](https://github.com/rak200/ui/issues/406)) ([197d9ba](https://github.com/rak200/ui/commit/197d9ba3e5e1731ed07497735c198feb8b2b4cf3))
* **card,toast:** a surface answers a focus once, and not again as the focus moves inside it ([#407](https://github.com/rak200/ui/issues/407)) ([608aafb](https://github.com/rak200/ui/commit/608aafb0a03f9831165bfe46fa584965239dee3a))
* **card,toast:** a surface's lights take a field's tint, where dark Glass drew them grey ([#401](https://github.com/rak200/ui/issues/401)) ([e00d102](https://github.com/rak200/ui/commit/e00d102e516983fed207a9c884495f4585f505d8))
* **input,select:** a field's edge takes the darkening's place, and its band shows over a select ([#403](https://github.com/rak200/ui/issues/403)) ([41893b1](https://github.com/rak200/ui/commit/41893b187db067973be94cfcb7d333d25a4ced64))
* **menu:** a click on what an item holds chooses it, as a click on the item does ([#408](https://github.com/rak200/ui/issues/408)) ([3d20d33](https://github.com/rak200/ui/commit/3d20d33188c19c2d9d32448dfd5aa8d15437a100))
* **menu:** an item written hidden is left out, and one the page hides no longer stops the keys ([#414](https://github.com/rak200/ui/issues/414)) ([7f9ea66](https://github.com/rak200/ui/commit/7f9ea667873fd06e5dc6b0b78950eabb06447e2f))
* **tooltip:** written into a page through innerHTML, a tooltip hands its trigger the sentence ([#413](https://github.com/rak200/ui/issues/413)) ([d652ecc](https://github.com/rak200/ui/commit/d652ecc752ff18d4c820c1f675e033eacea70984))

## [0.9.3](https://github.com/rak200/ui/compare/0.9.2...0.9.3) (2026-11-13)


### Bug Fixes

* **button,menu:** an icon beside a label sits centred on its line, and the label with it ([#396](https://github.com/rak200/ui/issues/396)) ([3bc5ccc](https://github.com/rak200/ui/commit/3bc5ccc52abe0983818fa09e7212b8ef7e5c9834))
* **icon,button,menu:** an icon sits on its line's middle, fitted to it in a control ([#398](https://github.com/rak200/ui/issues/398)) ([db16e8e](https://github.com/rak200/ui/commit/db16e8ecbb65ff6f068a6503c060788cba4d2ccf))
* **icon:** a name that drew nothing is warned about once the page has loaded ([#400](https://github.com/rak200/ui/issues/400)) ([ae91858](https://github.com/rak200/ui/commit/ae91858f7538b71c1bb3884ff4a469bd641a8343))

## [0.9.2](https://github.com/rak200/ui/compare/0.9.1...0.9.2) (2026-11-12)


### Features

* **tokens,menu:** a compact density, chosen on any region with data-ui-density ([#392](https://github.com/rak200/ui/issues/392)) ([715e020](https://github.com/rak200/ui/commit/715e02042a95e104e3b581ed2e2d0b2f0573f940))

## [0.9.1](https://github.com/rak200/ui/compare/0.9.0...0.9.1) (2026-11-12)


### Performance Improvements

* **theme:** Glass's card no longer leans toward the pointer, which cost it frames ([#387](https://github.com/rak200/ui/issues/387)) ([d2974b3](https://github.com/rak200/ui/commit/d2974b3589172e88086d5f924f7589cc6f5b9a7b))

## [0.9.0](https://github.com/rak200/ui/compare/0.8.8...0.9.0) (2026-11-10)


### ⚠ BREAKING CHANGES

* **button,input,checkbox,radio:** a `<ui-button>` inside a form now submits it when clicked, since `type` defaults to `submit` as on `<button>`. Give `type="button"` to a button that should not, and drop any handler that sent the form from a button's click, which would now send it twice.

### Bug Fixes

* **button,input,checkbox,radio:** a form is submitted from inside it, by a ui-button or by Enter ([#381](https://github.com/rak200/ui/issues/381)) ([ac0e69c](https://github.com/rak200/ui/commit/ac0e69c317dba83e46dcf871bbb5c9fd43bb31aa))
* **input,checkbox,select,radio:** a field is enabled again with the fieldset that disabled it ([#385](https://github.com/rak200/ui/issues/385)) ([8aa9240](https://github.com/rak200/ui/commit/8aa9240ec37af3bc069953af377d8b39c423a85e))
* **input,checkbox,select,radio:** a form the browser restores comes back as the reader left it ([#384](https://github.com/rak200/ui/issues/384)) ([33266c7](https://github.com/rak200/ui/commit/33266c722cc5f411ae7c8ebfbf9f5cd27e11f561))

## [0.8.8](https://github.com/rak200/ui/compare/0.8.7...0.8.8) (2026-11-05)


### Features

* **tooltip,menu:** placed by CSS anchor positioning, on Chrome 144, Firefox 148 and Safari 26.2 ([#375](https://github.com/rak200/ui/issues/375)) ([1120c56](https://github.com/rak200/ui/commit/1120c56a1fd31732d64c4e6f99c0cd4ab83699ca))


### Bug Fixes

* **select:** each choice in a disabled group carries disabled itself, which iOS honours ([#373](https://github.com/rak200/ui/issues/373)) ([8f7d63e](https://github.com/rak200/ui/commit/8f7d63eca3c202d172e06ce3368818b861c8eae0))

## [0.8.7](https://github.com/rak200/ui/compare/0.8.6...0.8.7) (2026-11-05)


### Performance Improvements

* **dialog:** Matrix's rain is drawn ahead in an idle moment, with one blur a tile, not as it opens ([#371](https://github.com/rak200/ui/issues/371)) ([aecfde3](https://github.com/rak200/ui/commit/aecfde3905ab368ad49ca73e739a435e8835286e))

## [0.8.6](https://github.com/rak200/ui/compare/0.8.5...0.8.6) (2026-11-04)


### Features

* a theme carries a motion taste, and RFC 0004's effects get the query they draw under ([#325](https://github.com/rak200/ui/issues/325)) ([aad7d1c](https://github.com/rak200/ui/commit/aad7d1cf58de782c2b8397a658b95dbee7613ed8))
* **button:** a press shatters the button under Matrix, its pieces held apart until let go ([#330](https://github.com/rak200/ui/issues/330)) ([6c0e3f3](https://github.com/rak200/ui/commit/6c0e3f372ca9bd1d4855f1d0efc13248a8ec0519))
* **button:** a sheen sweeps the button at the focus under Glass, with a loop's period and its count ([#333](https://github.com/rak200/ui/issues/333)) ([0034113](https://github.com/rak200/ui/commit/003411324b5e2c256c87516ea5093e9091d7f72f))
* **button:** Glass's taste begins — a light held inside at the focus, and a press that springs ([#331](https://github.com/rak200/ui/issues/331)) ([a0647a6](https://github.com/rak200/ui/commit/a0647a684246085c162d8ac65919a8a71191b394))
* **button:** Matrix's taste, in light — a tint, a glow, a burst and a press with no colour ([#328](https://github.com/rak200/ui/issues/328)) ([d8de0ee](https://github.com/rak200/ui/commit/d8de0ee20c15c2065ff8d4ca3fe811b0a7b88036))
* **button:** the first effects and the default taste — raise, lift, squish and sink ([#326](https://github.com/rak200/ui/issues/326)) ([46394c3](https://github.com/rak200/ui/commit/46394c3032a2d4e26dd78f5bd51e1b501a750a9a))
* **button:** the focus ring glides over from the control the reader saw it on last ([#327](https://github.com/rak200/ui/issues/327)) ([60dde56](https://github.com/rak200/ui/commit/60dde5656bb9f95306bcf0cdb3c8264fe25e1c57))
* **button:** the focus ring glitches under Matrix, shaken and split into the danger and the info ([#329](https://github.com/rak200/ui/issues/329)) ([57cab5c](https://github.com/rak200/ui/commit/57cab5c694a1f0b1eb36630cbebcc431bb13f3c9))
* **button:** under Glass a press spreads a ripple from where it landed, with no pressed colour ([#335](https://github.com/rak200/ui/issues/335)) ([c53bf29](https://github.com/rak200/ui/commit/c53bf2904f6ce1428d1afd9ad49b93353fe799e7))
* **button:** under Glass the focus ring comes into focus from a blur, and blurs away as it leaves ([#332](https://github.com/rak200/ui/issues/332)) ([dd13d80](https://github.com/rak200/ui/commit/dd13d80ae822781ef68429e9a70946bf0e3768b9))
* **button:** under Glass the pointer lights the button — a spotlight, a cast shadow and a lit edge ([#334](https://github.com/rak200/ui/issues/334)) ([cc9325e](https://github.com/rak200/ui/commit/cc9325e42632c1a0365b380dec038d549f6ee79c))
* **card:** a card fades in as it is put on the page, and leave() fades it out and removes it ([#353](https://github.com/rak200/ui/issues/353)) ([fdf504b](https://github.com/rak200/ui/commit/fdf504b0538af5bb31b40cfdeecf65cfadfe57b2))
* **card:** a card rises under the pointer, and rises and lifts while a focus it holds is seen ([#350](https://github.com/rak200/ui/issues/350)) ([4ce2b69](https://github.com/rak200/ui/commit/4ce2b69169f28e851848aae963d9b77d7a58fd01))
* **card:** under Glass a card comes out of a grain and dissolves into one, a filter over it ([#355](https://github.com/rak200/ui/issues/355)) ([2fb9b62](https://github.com/rak200/ui/commit/2fb9b624ffbb1bc34ba7f5f2cf12f2165b397112))
* **card:** under Glass the pointer lights, casts, edges and tilts a card, and a focus sweeps it ([#352](https://github.com/rak200/ui/issues/352)) ([b85512b](https://github.com/rak200/ui/commit/b85512bb4384971cd95c8396786c19cd05c8c00b))
* **card:** under Matrix a card comes and goes in pieces, cut by a filter over it and never copied ([#354](https://github.com/rak200/ui/issues/354)) ([cef56d1](https://github.com/rak200/ui/commit/cef56d1b49477aab3059c51ae04c6d6888c974e0))
* **card:** under Matrix a card tints and glows under the pointer, and tints and bursts at a focus ([#351](https://github.com/rak200/ui/issues/351)) ([f31a540](https://github.com/rak200/ui/commit/f31a540bf0ac758438bcc1db1183590a9a71f915))
* **checkbox,radio:** a check draws the tick on, springs the switch's thumb, pops the radio's dot ([#344](https://github.com/rak200/ui/issues/344)) ([4429383](https://github.com/rak200/ui/commit/4429383f0d1cc5938e76c8268c8a20da8843a4f8))
* **checkbox,radio:** a drawn control takes the hover colour and rises, lifts and glides its ring ([#345](https://github.com/rak200/ui/issues/345)) ([95c39db](https://github.com/rak200/ui/commit/95c39db1f7bf9553b12253ca290821df07c0a35c))
* **checkbox,radio:** a drawn control's label takes the accent, and in error it pulses and flashes ([#346](https://github.com/rak200/ui/issues/346)) ([86624fa](https://github.com/rak200/ui/commit/86624fa87ddc8e6f5ab1456275191cf7511b4188))
* **checkbox,radio:** under Glass a drawn control lights inside, sweeps a sheen and glows in error ([#348](https://github.com/rak200/ui/issues/348)) ([69e9e4f](https://github.com/rak200/ui/commit/69e9e4fc39dc87991cbf05dccc6d7f8f36b0a45a))
* **checkbox,radio:** under Glass the pointer lights a drawn control — its sheen, a cast and an edge ([#349](https://github.com/rak200/ui/issues/349)) ([f7a5adf](https://github.com/rak200/ui/commit/f7a5adf33437e49659985117cbd33e7767d39bed))
* **checkbox,radio:** under Matrix a drawn control tints, glows and bursts, and an error splits ([#347](https://github.com/rak200/ui/issues/347)) ([bdadac8](https://github.com/rak200/ui/commit/bdadac80d627ea19ac4ade9e293377892cf57b25))
* **dialog:** under Glass the page behind a dialog blurs, and the scrim's fade becomes a choice ([#362](https://github.com/rak200/ui/issues/362)) ([7e77141](https://github.com/rak200/ui/commit/7e7714159e817171c7216670f1e2deb8bf133686))
* **dialog:** under Matrix a dialog's panel comes and goes in pieces, and under Glass in a grain ([#361](https://github.com/rak200/ui/issues/361)) ([448d19c](https://github.com/rak200/ui/commit/448d19cc2024fffa2deffde52d32a19bbe3fcf42))
* **dialog:** under Matrix code rains over a dialog's scrim, drawn in the accent the page resolves ([#363](https://github.com/rak200/ui/issues/363)) ([57b476a](https://github.com/rak200/ui/commit/57b476a49742b6888370bf0ae71fe821e31080c7))
* **icon:** an icon's strokes are drawn in as it arrives, and the pointer lights it in the accent ([#369](https://github.com/rak200/ui/issues/369)) ([2799e41](https://github.com/rak200/ui/commit/2799e412e36e1bbc51900db3a158445aa4e967cb))
* **input,select:** a field rises under the pointer and lifts at the focus, its ring gliding over ([#339](https://github.com/rak200/ui/issues/339)) ([484513e](https://github.com/rak200/ui/commit/484513e041189ffae843b8b0ed4ca9fa3dcefa92))
* **input,select:** a field's label takes the accent at the focus, and an error pulses and flashes ([#340](https://github.com/rak200/ui/issues/340)) ([6edc5ca](https://github.com/rak200/ui/commit/6edc5caa292629c893cccee0df28df0402264cb4))
* **input,select:** under Glass a field holds a light inside, sweeps a sheen and glows in error ([#342](https://github.com/rak200/ui/issues/342)) ([8c58116](https://github.com/rak200/ui/commit/8c581163b4a8f4599a1bd83f75a0ead4c047cafd))
* **input,select:** under Glass the pointer lights a field — its tint, a cast shadow and a lit edge ([#343](https://github.com/rak200/ui/issues/343)) ([4bd45aa](https://github.com/rak200/ui/commit/4bd45aa6b086784d186d2757d265e7628d29c9fa))
* **input,select:** under Matrix a field tints, glows, bursts and glitches, and an error splits ([#341](https://github.com/rak200/ui/issues/341)) ([7487edd](https://github.com/rak200/ui/commit/7487edd96efeb604017825206468dc06288414af))
* **menu:** a menu's items cascade in, its panel folds away, and its caret flips ([#367](https://github.com/rak200/ui/issues/367)) ([d7b8fc6](https://github.com/rak200/ui/commit/d7b8fc6107c64c2e678d0908e8cc70f32e7e80ff))
* **menu:** the trigger answers the pointer, the focus and a press as a secondary button does ([#337](https://github.com/rak200/ui/issues/337)) ([bdbc3a3](https://github.com/rak200/ui/commit/bdbc3a3bd8669fd078268fb5ae209db90c6f2f5b))
* **select:** a select's drawn list opens and closes as a menu's panel does, its caret flipping ([#368](https://github.com/rak200/ui/issues/368)) ([a000634](https://github.com/rak200/ui/commit/a000634dc55c925c3cb5643ae1523ce46bf2f09d))
* **table:** the row under the pointer takes a veil, frosts under Glass, and a row added glows in ([#369](https://github.com/rak200/ui/issues/369)) ([a8bf260](https://github.com/rak200/ui/commit/a8bf260b192ab8b188f39fdffb9f898747559550))
* the playground reduces motion on request, collapsing what the reader's setting collapses ([#321](https://github.com/rak200/ui/issues/321)) ([d008ea4](https://github.com/rak200/ui/commit/d008ea4e58e2875f87ad08490f46bc2e316a9952))
* **toast:** a toast answers the pointer and a focus in it as a card does, in every theme ([#356](https://github.com/rak200/ui/issues/356)) ([ab2f01f](https://github.com/rak200/ui/commit/ab2f01f55ba9ee7f08ed8584b2ec10534544a276))
* **toast:** a toast slides in from the page's edge and out toward it, and leaves in a state ([#357](https://github.com/rak200/ui/issues/357)) ([3396369](https://github.com/rak200/ui/commit/33963691233a81eeccc193eedbada81807c3b608))
* **toast:** the time a toast has left is a ring round its dismiss button ([#358](https://github.com/rak200/ui/issues/358)) ([e9815ec](https://github.com/rak200/ui/commit/e9815eccd71a94a053f430ee8205d4b80a640717))
* **toast:** the toasts a toaster holds spring into their place as one arrives or leaves ([#359](https://github.com/rak200/ui/issues/359)) ([f56cab8](https://github.com/rak200/ui/commit/f56cab828776f1f182b4e5895ed6c8a71556d5b3))
* **toast:** under Matrix a toast comes and goes on a wind, and under Glass in and out of focus ([#360](https://github.com/rak200/ui/issues/360)) ([806ee52](https://github.com/rak200/ui/commit/806ee52eeb127ec9fd5d90155a56af30a93a0202))
* **tooltip:** a tip opened as another closes glides over from where the other was ([#366](https://github.com/rak200/ui/issues/366)) ([6105b26](https://github.com/rak200/ui/commit/6105b268fb2b72c665c177259c3946bb9fe0a5cb))
* **tooltip:** a tip rises as it shows and sinks as it goes, and under Glass comes into focus ([#364](https://github.com/rak200/ui/issues/364)) ([924aa70](https://github.com/rak200/ui/commit/924aa707689faf9b3721655d29176638199242aa))

## [0.8.5](https://github.com/rak200/ui/compare/0.8.4...0.8.5) (2026-10-23)


### Bug Fixes

* **table:** the box takes a tab stop only while its table overflows, and asks for no name ([#308](https://github.com/rak200/ui/issues/308)) ([744d8c8](https://github.com/rak200/ui/commit/744d8c854d2754558d4af49252c751c81159a317))

## [0.8.4](https://github.com/rak200/ui/compare/0.8.3...0.8.4) (2026-10-22)


### Features

* **select:** draw the list where the engine hands it to the page ([#304](https://github.com/rak200/ui/issues/304)) ([84a9a61](https://github.com/rak200/ui/commit/84a9a61857657709c926307ac67b5247e7090e49))


### Bug Fixes

* **menu,tooltip:** right to left, the panel and the tip open from their triggers ([#307](https://github.com/rak200/ui/issues/307)) ([55d86a6](https://github.com/rak200/ui/commit/55d86a6e4b59770f154730bf7fb11d66d6912764))
* **menu:** Space chooses a button, and joins the typeahead only while a search is in progress ([#306](https://github.com/rak200/ui/issues/306)) ([787b4e5](https://github.com/rak200/ui/commit/787b4e5f7e934a9db0be7c663f55eedd3db926fb))

## [0.8.3](https://github.com/rak200/ui/compare/0.8.2...0.8.3) (2026-10-16)


### Bug Fixes

* **menu:** the panel hangs from where its trigger rests, which RFC 0004 now moves as a button ([#295](https://github.com/rak200/ui/issues/295)) ([5f19ac0](https://github.com/rak200/ui/commit/5f19ac09264cd9d22213c8d6f699f2608119563e))
* **menu:** the panel is placed before it shows, and RFC 0004's effects look alike ([#293](https://github.com/rak200/ui/issues/293)) ([f7645ff](https://github.com/rak200/ui/commit/f7645ff9202a657d5a685c2f7f3ab4c813d1b2c3))

## [0.8.2](https://github.com/rak200/ui/compare/0.8.1...0.8.2) (2026-10-13)


### Features

* **tokens:** the focus ring takes the accent, and RFC 0004's prototypes are reviewed ([#290](https://github.com/rak200/ui/issues/290)) ([ebdc67d](https://github.com/rak200/ui/commit/ebdc67d4f332b204f8c08d603ce47a3c87ab79fe))

## [0.8.1](https://github.com/rak200/ui/compare/0.8.0...0.8.1) (2026-10-09)


### Bug Fixes

* **dialog:** a dialog reopened before its close is reported stays open ([#287](https://github.com/rak200/ui/issues/287)) ([b6e0a88](https://github.com/rak200/ui/commit/b6e0a88d126ae9addc0b6332cc5e843696dd4c3c))

## [0.8.0](https://github.com/rak200/ui/compare/0.7.4...0.8.0) (2026-10-05)


### ⚠ BREAKING CHANGES

* the primary button reads --ui-color-primary-contrast, --ui-color-primary-hover and --ui-color-primary-pressed. A host that overrides --ui-color-accent-contrast, --ui-color-accent-hover or --ui-color-accent-pressed still moves the checked controls, but no longer the primary button: set the primary's names too. Overriding --ui-color-accent moves both, as before.

### Features

* Glass edges its buttons as glass, and a button hovers on its edge ([#279](https://github.com/rak200/ui/issues/279)) ([e7ee0eb](https://github.com/rak200/ui/commit/e7ee0eba116de7e6799f960a508b574d87d861c4))
* Glass fills a checked control at 0.80 and inverts the primary button ([7d1ba57](https://github.com/rak200/ui/commit/7d1ba579cdda3dd3ba885b213584c283c40b895b))
* Glass fills its controls with glass, and keeps their edges opaque ([#276](https://github.com/rak200/ui/issues/276)) ([3e365e9](https://github.com/rak200/ui/commit/3e365e997880afaf689364a1dcc958c2f45368bb))

## [0.7.4](https://github.com/rak200/ui/compare/0.7.3...0.7.4) (2026-10-04)


### Features

* Glass, its raised surfaces frosted over the page it documents ([#273](https://github.com/rak200/ui/issues/273)) ([37e8567](https://github.com/rak200/ui/commit/37e8567f5702545c3d71338f54cce0f9c7492df4))

## [0.7.3](https://github.com/rak200/ui/compare/0.7.2...0.7.3) (2026-10-04)


### Features

* a theme can write a value in error in its own colour, and Matrix writes it in the danger ([#271](https://github.com/rak200/ui/issues/271)) ([a348958](https://github.com/rak200/ui/commit/a3489584cfa6995cf68a986b562b427b1043b9df))

## [0.7.2](https://github.com/rak200/ui/compare/0.7.1...0.7.2) (2026-10-04)


### Features

* a raised surface's glow is lit in its own colour, and a toast's in its edge ([#270](https://github.com/rak200/ui/issues/270)) ([51f01b6](https://github.com/rak200/ui/commit/51f01b6daec1c867f18363bf1db83753cfc911f6))
* a theme lights a control's glow in the control's own colour ([#263](https://github.com/rak200/ui/issues/263)) ([686d585](https://github.com/rak200/ui/commit/686d5857a1b6d5c881433dcef9cca2d3b760f4f8))
* a theme's glow lights the buttons and the menu's trigger, brighter under the pointer ([#269](https://github.com/rak200/ui/issues/269)) ([bf1747e](https://github.com/rak200/ui/commit/bf1747ed623129e0161362ffb273a68bafa85127))
* a theme's glow lights the text fields and the select ([#266](https://github.com/rak200/ui/issues/266)) ([ef6a9c4](https://github.com/rak200/ui/commit/ef6a9c45784b715783677ae4bf3dba53fbf3a65f))
* what floats over the page is edged in the text when the reader asks for more contrast ([#262](https://github.com/rak200/ui/issues/262)) ([16c437f](https://github.com/rak200/ui/commit/16c437fea0edb5b0a234b02fb2d8def861a0b6d7))

## [0.7.1](https://github.com/rak200/ui/compare/0.7.0...0.7.1) (2026-10-04)


### Features

* the package ships themes as data, with themeStyleSheet() and Matrix ([#259](https://github.com/rak200/ui/issues/259)) ([23479aa](https://github.com/rak200/ui/commit/23479aa60aaa9dab4f6160d669a44f6c4d27e296))

## [0.7.0](https://github.com/rak200/ui/compare/0.6.15...0.7.0) (2026-10-04)


### ⚠ BREAKING CHANGES

* the accent's label is derived, and its states move toward the pole with room ([#253](https://github.com/rak200/ui/issues/253))

### Features

* a reader who asks for more contrast gets black and white, answered in the token layer ([#258](https://github.com/rak200/ui/issues/258)) ([f66a7fd](https://github.com/rak200/ui/commit/f66a7fdc3ef87467ab6b778235183c0bfd6f85f1))
* the accent's label is derived, and its states move toward the pole with room ([#253](https://github.com/rak200/ui/issues/253)) ([8425613](https://github.com/rak200/ui/commit/8425613ff2e2372f6c52375126d2d5f0c855131d))

## [0.6.15](https://github.com/rak200/ui/compare/0.6.14...0.6.15) (2026-10-04)


### Features

* a select's choices paint their own surface ([#247](https://github.com/rak200/ui/issues/247)) ([4bf23f7](https://github.com/rak200/ui/commit/4bf23f78758187a39e6bd76d52fb9765b5e5468c))
* a toast carries an icon for its variant, its edge goes round in one colour, and info is cyan ([#248](https://github.com/rak200/ui/issues/248)) ([e976d26](https://github.com/rak200/ui/commit/e976d2666c0126a507eb431b5b46e83a980c919d))

## [0.6.14](https://github.com/rak200/ui/compare/0.6.13...0.6.14) (2026-10-04)


### Features

* a dialog draws the card's boundary ([#245](https://github.com/rak200/ui/issues/245)) ([c9cac7c](https://github.com/rak200/ui/commit/c9cac7c014efc91bca2b62d84e9ecc7298511fee))

## [0.6.13](https://github.com/rak200/ui/compare/0.6.12...0.6.13) (2026-10-04)


### Features

* a checked control's mark takes the accent's label ([#241](https://github.com/rak200/ui/issues/241)) ([4850bd3](https://github.com/rak200/ui/commit/4850bd3ede104afc4c74a069ce9dda8697e0ac53))

## [0.6.12](https://github.com/rak200/ui/compare/0.6.11...0.6.12) (2026-10-04)


### Features

* a switch, off, is an empty box ([#239](https://github.com/rak200/ui/issues/239)) ([80f7abb](https://github.com/rak200/ui/commit/80f7abb23f80db1f0315f17a6292879a01b16d18))

## [0.6.11](https://github.com/rak200/ui/compare/0.6.10...0.6.11) (2026-10-04)


### Bug Fixes

* a neutral hover a reader can see, at 16% and 26% against a floor of 1.25 ([#235](https://github.com/rak200/ui/issues/235)) ([69d675c](https://github.com/rak200/ui/commit/69d675cb9c848f0240f02e2920a0e8b5aaae8b18))

## [0.6.10](https://github.com/rak200/ui/compare/0.6.9...0.6.10) (2026-09-25)


### Bug Fixes

* **dialog:** the title observer is released when the element leaves ([#211](https://github.com/rak200/ui/issues/211)) ([4afc81d](https://github.com/rak200/ui/commit/4afc81da000e5207113a0ca159f3ff12b9d41e57))

## [0.6.9](https://github.com/rak200/ui/compare/0.6.8...0.6.9) (2026-09-23)


### Features

* **radio:** the handoff reaches ui-radio-group, and the rollout closes ([#205](https://github.com/rak200/ui/issues/205)) ([c6cab2b](https://github.com/rak200/ui/commit/c6cab2bef02147ccb91b74c78b78bba09e10b289))

## [0.6.8](https://github.com/rak200/ui/compare/0.6.7...0.6.8) (2026-09-23)


### Features

* **select:** the handoff reaches ui-select ([#203](https://github.com/rak200/ui/issues/203)) ([a124db4](https://github.com/rak200/ui/commit/a124db40626b92de104091a36cbc91e4216e8274))

## [0.6.7](https://github.com/rak200/ui/compare/0.6.6...0.6.7) (2026-09-23)


### Features

* **input:** the handoff reaches ui-input and ui-textarea ([#201](https://github.com/rak200/ui/issues/201)) ([a0a8d4b](https://github.com/rak200/ui/commit/a0a8d4b65e5beae97555e2eb289e61d7be577e47))

## [0.6.6](https://github.com/rak200/ui/compare/0.6.5...0.6.6) (2026-09-23)


### Features

* **checkbox:** the handoff reaches ui-checkbox and ui-switch ([#199](https://github.com/rak200/ui/issues/199)) ([afc8acf](https://github.com/rak200/ui/commit/afc8acfe523d6f3f10f5ca528cc9ae4fb5d28263))

## [0.6.5](https://github.com/rak200/ui/compare/0.6.4...0.6.5) (2026-09-23)


### Features

* **menu:** the handoff reaches ui-menu, through a carrier both share ([#197](https://github.com/rak200/ui/issues/197)) ([813f8bb](https://github.com/rak200/ui/commit/813f8bb1feb1d92b0650b3d0145882a1749dead2))

## [0.6.4](https://github.com/rak200/ui/compare/0.6.3...0.6.4) (2026-09-20)


### Features

* **tooltip:** the handoff, proved on ui-button ([#195](https://github.com/rak200/ui/issues/195)) ([211867c](https://github.com/rak200/ui/commit/211867c59e290bf734052e8eb99b424328619b9d))

## [0.6.3](https://github.com/rak200/ui/compare/0.6.2...0.6.3) (2026-09-20)


### Bug Fixes

* **tooltip:** the tip takes its id back out when it goes ([#191](https://github.com/rak200/ui/issues/191)) ([6aa6fbb](https://github.com/rak200/ui/commit/6aa6fbbb0a6d042ddd152ac228858fe959ed8cfc))

## [0.6.2](https://github.com/rak200/ui/compare/0.6.1...0.6.2) (2026-09-20)


### Bug Fixes

* **toast:** the two survivors the diff-narrowed floor could not see ([#184](https://github.com/rak200/ui/issues/184)) ([d57ad34](https://github.com/rak200/ui/commit/d57ad34815555d4ef8177d1db6afd7e1a2088085))

## [0.6.1](https://github.com/rak200/ui/compare/0.6.0...0.6.1) (2026-09-19)


### Bug Fixes

* **tooltip:** remember a dismissal, and claim the key that made it ([#172](https://github.com/rak200/ui/issues/172)) ([12894a9](https://github.com/rak200/ui/commit/12894a9e3ea5b5f36b863de589555da209e199ee))

## [0.6.0](https://github.com/rak200/ui/compare/0.5.1...0.6.0) (2026-09-11)


### ⚠ BREAKING CHANGES

* remove <ui-field>, which the package never reached for ([#162](https://github.com/rak200/ui/issues/162))

### Features

* remove &lt;ui-field&gt;, which the package never reached for ([#162](https://github.com/rak200/ui/issues/162)) ([968c028](https://github.com/rak200/ui/commit/968c028778e23911dc6ec8b84b5ca895b6211466))

## [0.5.1](https://github.com/rak200/ui/compare/0.5.0...0.5.1) (2026-09-11)


### Features

* **tooltip:** say out loud that a description will not arrive ([#158](https://github.com/rak200/ui/issues/158)) ([6cb2834](https://github.com/rak200/ui/commit/6cb283460dd1f0603d4ccc67452fb655ca8dd8eb))

## [0.5.0](https://github.com/rak200/ui/compare/0.4.0...0.5.0) (2026-09-10)


### ⚠ BREAKING CHANGES

* **radio:** the group renders its own controls and its own frame ([#154](https://github.com/rak200/ui/issues/154))

### Features

* **radio:** the group renders its own controls and its own frame ([#154](https://github.com/rak200/ui/issues/154)) ([c670f9e](https://github.com/rak200/ui/commit/c670f9e31d7afc29f5422ff29d4ad97ce0f23579))

## [0.4.0](https://github.com/rak200/ui/compare/0.3.0...0.4.0) (2026-09-09)


### ⚠ BREAKING CHANGES

* **input,select:** the field renders its own control and its own frame ([#145](https://github.com/rak200/ui/issues/145))

### Features

* **input,select:** the field renders its own control and its own frame ([#145](https://github.com/rak200/ui/issues/145)) ([98a95d8](https://github.com/rak200/ui/commit/98a95d83001b95607a08ad8711998d54eadcf7f8))

## [0.3.0](https://github.com/rak200/ui/compare/0.2.19...0.3.0) (2026-09-09)


### ⚠ BREAKING CHANGES

* **checkbox:** `<ui-checkbox>` and `<ui-switch>` no longer take a slotted `<input type="checkbox">` and no longer go inside `<ui-field>`. Write the tag and its attributes instead — `label`, `name`, `value`, `checked`, `indeterminate`, `disabled`, `required` and `error` — or fill the `label` slot where the name needs markup.

### Features

* **checkbox:** the toggle renders its own control and its own label ([#140](https://github.com/rak200/ui/issues/140)) ([8031cca](https://github.com/rak200/ui/commit/8031cca6a2ae47579e52d56f5352e34fc2a4c627))

## [0.2.19](https://github.com/rak200/ui/compare/0.2.18...0.2.19) (2026-09-06)


### Features

* the playground renders under the token sheet, and switches scheme ([#129](https://github.com/rak200/ui/issues/129)) ([e3485b0](https://github.com/rak200/ui/commit/e3485b069035f13c3ccf0058b62b3cf842da7a07))

## [0.2.18](https://github.com/rak200/ui/compare/0.2.17...0.2.18) (2026-09-06)


### Features

* ui-table, a surface around your table, in the tree your table is in ([#126](https://github.com/rak200/ui/issues/126)) ([d5dcc2c](https://github.com/rak200/ui/commit/d5dcc2c66cb0b361c2049c8f5d14b21f638fe4f5))

## [0.2.17](https://github.com/rak200/ui/compare/0.2.16...0.2.17) (2026-09-05)


### Features

* ui-menu, both ends of one ARIA relationship in one shadow root ([#121](https://github.com/rak200/ui/issues/121)) ([c742df8](https://github.com/rak200/ui/commit/c742df869b7ce930a451c0c635e198ea493bfa77))

## [0.2.16](https://github.com/rak200/ui/compare/0.2.15...0.2.16) (2026-09-05)


### Features

* ui-toast, two live regions and a clock that is not a token ([#117](https://github.com/rak200/ui/issues/117)) ([fc35d10](https://github.com/rak200/ui/commit/fc35d1067c2815310c304398e9974be685578dd9))

## [0.2.15](https://github.com/rak200/ui/compare/0.2.14...0.2.15) (2026-09-04)


### Features

* ui-tooltip, placed by hand over a popover the platform lifts ([#114](https://github.com/rak200/ui/issues/114)) ([13a4345](https://github.com/rak200/ui/commit/13a434512bbadae8830b52e80b8cc620066704a4))

## [0.2.14](https://github.com/rak200/ui/compare/0.2.13...0.2.14) (2026-09-03)


### Features

* ui-card, and the elevation category it was holding ([#109](https://github.com/rak200/ui/issues/109)) ([9281f0f](https://github.com/rak200/ui/commit/9281f0f980125ef084901bf44e2ae82099b20d8b))

## [0.2.13](https://github.com/rak200/ui/compare/0.2.12...0.2.13) (2026-09-02)


### Features

* ui-radio-group, and the behaviour it did not have to write ([#105](https://github.com/rak200/ui/issues/105)) ([3bdc171](https://github.com/rak200/ui/commit/3bdc171be723c2ca862cdf1572e2048e0a71dd2c))

## [0.2.12](https://github.com/rak200/ui/compare/0.2.11...0.2.12) (2026-08-30)


### Features

* an icon element, and the glyph set behind it ([#100](https://github.com/rak200/ui/issues/100)) ([f34e552](https://github.com/rak200/ui/commit/f34e55224d83df2f90a4019d10948929a210a398))

## [0.2.11](https://github.com/rak200/ui/compare/0.2.10...0.2.11) (2026-08-30)


### Features

* ui-select, a native select the token layer draws the box for ([#96](https://github.com/rak200/ui/issues/96)) ([91929ec](https://github.com/rak200/ui/commit/91929ecc9efde1c5dcc97c145b26d7477af9a600)), closes [#17](https://github.com/rak200/ui/issues/17)

## [0.2.10](https://github.com/rak200/ui/compare/0.2.9...0.2.10) (2026-08-30)


### Features

* ui-checkbox and ui-switch, drawn because the platform has no switch ([#93](https://github.com/rak200/ui/issues/93)) ([f2d98f3](https://github.com/rak200/ui/commit/f2d98f385caa8d0ab05f1e4ed884468e63f02d0f)), closes [#14](https://github.com/rak200/ui/issues/14) [#16](https://github.com/rak200/ui/issues/16)

## [0.2.9](https://github.com/rak200/ui/compare/0.2.8...0.2.9) (2026-08-30)


### Bug Fixes

* reserve the scroll lock's gutter only where the scrollbar takes space ([#90](https://github.com/rak200/ui/issues/90)) ([23680b7](https://github.com/rak200/ui/commit/23680b77be4e09a781b90710636684e59f6a9b55))

## [0.2.8](https://github.com/rak200/ui/compare/0.2.7...0.2.8) (2026-08-29)


### Features

* ui-input and ui-textarea, with the control left in the light DOM ([#87](https://github.com/rak200/ui/issues/87)) ([1e2e7ca](https://github.com/rak200/ui/commit/1e2e7caabf702443a9d3485256986a76c50827b6))

## [0.2.7](https://github.com/rak200/ui/compare/0.2.6...0.2.7) (2026-08-29)


### Features

* ui-dialog, a modal that delegates its trap to the platform ([#85](https://github.com/rak200/ui/issues/85)) ([e8c5d94](https://github.com/rak200/ui/commit/e8c5d94b91bef4a5134c32bf3eed35eaff0569a5))

## [0.2.6](https://github.com/rak200/ui/compare/0.2.5...0.2.6) (2026-08-29)


### Bug Fixes

* the platform's tap highlight painted over the pressed state ([#83](https://github.com/rak200/ui/issues/83)) ([ca4b406](https://github.com/rak200/ui/commit/ca4b4063fba93883a099ef5724fbbf770aa83f1f))

## [0.2.5](https://github.com/rak200/ui/compare/0.2.4...0.2.5) (2026-08-28)


### Features

* the visual language — the derived half, motion, and the button's interaction states ([#77](https://github.com/rak200/ui/issues/77)) ([d071d44](https://github.com/rak200/ui/commit/d071d441ded9a5a5130f70b0d453cb8fa8a53e98))

  Appearing tokens, because adding one widens `Token` and code that enumerates the set finds out at
  compile time: `--ui-duration-100` and `--ui-easing-state` as grounds, and `--ui-duration-state`,
  `--ui-color-hover`, `--ui-color-pressed`, `--ui-color-accent-hover` and `--ui-color-accent-pressed`
  as derived. New exports: `derivedTokens`, `formulas`, `DerivedToken`. The supported override shape
  is a partial map; an exhaustive `Record<Token, string>` is the pattern that breaks.

## [0.2.4](https://github.com/rak200/ui/compare/0.2.3...0.2.4) (2026-08-15)


### Features

* a dark scheme, carried inside each token rather than beside it ([#62](https://github.com/rak200/ui/issues/62)) ([1720102](https://github.com/rak200/ui/commit/1720102ae7984a19c818252062bff5f8a127d49f))

## [0.2.3](https://github.com/rak200/ui/compare/0.2.2...0.2.3) (2026-08-15)


### Bug Fixes

* the focus ring was below the contrast floor it exists to clear ([#60](https://github.com/rak200/ui/issues/60)) ([d366c11](https://github.com/rak200/ui/commit/d366c11d56b3c6e7836b4a189ee2253b84c2f34d))

## [0.2.2](https://github.com/rak200/ui/compare/0.2.1...0.2.2) (2026-08-14)


### Features

* a Storybook playground, with the stories that make it reviewable ([#52](https://github.com/rak200/ui/issues/52)) ([a35e33a](https://github.com/rak200/ui/commit/a35e33ab7758066c2bdc35e167d7e2a5d0e6baa8))

## [0.2.1](https://github.com/rak200/ui/compare/0.2.0...0.2.1) (2026-08-08)


### Features

* `<ui-field>` — label, help and error association ([#38](https://github.com/rak200/ui/issues/38)) ([1ba600b](https://github.com/rak200/ui/commit/1ba600bfcf7bb10b789267512e7198e5a916d6c6))

## [0.2.0](https://github.com/rak200/ui/compare/0.1.2...0.2.0) (2026-08-08)


### ⚠ BREAKING CHANGES

* the element prefix is `ui-`, from the repository name ([#34](https://github.com/rak200/ui/issues/34))

### Features

* the element prefix is `ui-`, from the repository name ([#34](https://github.com/rak200/ui/issues/34)) ([f58c92e](https://github.com/rak200/ui/commit/f58c92eeed9299bd37de2515d07934d748f43f89))

## [0.1.2](https://github.com/rak200/ui/compare/0.1.1...0.1.2) (2026-08-08)


### Bug Fixes

* public docs pointed at a private repository ([#31](https://github.com/rak200/ui/issues/31)) ([5efc43b](https://github.com/rak200/ui/commit/5efc43b81bc5991aad514f57d213e1f409385a63))

## [0.1.1](https://github.com/rak200/ui/compare/0.1.0...0.1.1) (2026-08-02)


### Features

* publish to npm on release, over OIDC with no stored token ([#6](https://github.com/rak200/ui/issues/6)) ([4db8777](https://github.com/rak200/ui/commit/4db87773cbf9a97c40c3abc6935a9048eaf0ad31))

## 0.1.0 (2026-08-02)


### Features

* scaffold the repository from the rak200 baseline ([2ff0598](https://github.com/rak200/ui/commit/2ff0598d2e4c18a98141b0e3ebf20330b73e6a77))
* the token layer and rak-button ([#1](https://github.com/rak200/ui/issues/1)) ([7ba8ed6](https://github.com/rak200/ui/commit/7ba8ed64dec69183ea0850f871f9109f9895fb70))


### Bug Fixes

* bare release tags, and a first release of 0.1.0 rather than 1.0.0 ([#4](https://github.com/rak200/ui/issues/4)) ([06f6d7b](https://github.com/rak200/ui/commit/06f6d7bc7b17a49eb4631ded744a50dcc63d2e10))
* keep the formatter off release-please's files ([#5](https://github.com/rak200/ui/issues/5)) ([332402d](https://github.com/rak200/ui/commit/332402d325516bf8b40476a8e788726c028138a5))
