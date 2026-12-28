# hemogram

Draws a subset of flowcharts written in Mermaid syntax, as SVG. Written in [Blood](https://github.com/anomalyco/blood).
Not affiliated with Mermaid, and not a drop-in replacement.

```sh
blood build -o hemogram
./hemogram flow.mmd > flow.svg
./playground/build.sh   # playground/index.html, side by side with Mermaid
```

Supported: `graph`/`flowchart` with `TD`, `TB`, `LR`; `[ ]`, `( )`, `(( ))`, `((( )))`, `([ ])`, `[( )]`, `[[ ]]`,
`{ }`, `{{ }}`, `> ]`, `[/ /]`, `[\ \]`, `[/ \]`, `[\ /]` nodes; `A & B --> C`; `<br/>` in labels; hyphens inside ids; `classDef`, `class`, `:::` and `style`
(`fill`, `stroke`, `stroke-width`, `stroke-dasharray`, `color`, `font-family`, `font-size`, `font-weight`, `font-style`;
also `fontFamily` and `fontSize` in `%%{init}%%`. The command line estimates text width, so an unusual font may not fit;
the playground measures it; `click` and `linkStyle` are ignored); links `-->`, `---`, `==>`,
`-.->`, `--o`, `--x`, `<-->`, with `|labels|` or `-- labels -->`; nested `subgraph ... end`. One dark "blood" theme.
Not supported: links to a subgraph, `direction` inside a subgraph (ignored), the `@{ shape: ... }` syntax,
other diagram types.

The playground times both from source text to SVG on screen. hemogram is faster mainly because it does far less
than Mermaid (text width is estimated, routing is simpler), not because of the language.
