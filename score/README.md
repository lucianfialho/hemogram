# Scoreboard

Draws real flowcharts with mermaid.js, hemogram and Blood's `mermaid` package, and counts what goes wrong:
refusals, lines through boxes, overlaps, spilling or different text, and a different reading order.

    python3 -I corpus.py DIR            # fetch charts (mermaid docs in DIR/docs.md, GitHub search in DIR/search.json)
    python3 -I run.py DIR HEMOGRAM OFFICIAL_RUNNER
    node measure.mjs DIR /path/to/puppeteer.js /path/to/mermaid.min.js
    python3 -I report.py DIR

`official-runner.blood.txt` is the `main` that dumps the official package's boxes and lines.
The charts belong to their authors and are not committed. The GitHub search changes over time.
