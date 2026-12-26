"""Rebuild standalone Play.html files with Python 3, preserving the MCP exports."""
import base64
import json
import re
from pathlib import Path


def data_url(mime, data):
    return f"data:{mime};base64," + base64.b64encode(data).decode("ascii")


def js(value):
    return json.dumps(value).replace("<", r"\u003c")


def build(folder):
    def read(name):
        return (folder / name).read_text(encoding="utf-8")

    html = read("index.html")
    html = re.sub(r'<link [^>]*href="(?:https:)?//[^>]+>', '', html)
    # Let Mine Sweeper's own applyTheme() use the bundled arcade background.
    html = html.replace('background-image: url("https://cdn.astrocade.com/assets/arcade_background.png") !important;', '')
    config = json.loads(read("game_config.json"))
    assets = json.loads(read("asset_map.json"))
    for key, asset in assets.items():
        ext = Path(asset["url"]).suffix
        mime = {".webp": "image/webp", ".mp3": "audio/mpeg"}[ext]
        content = (folder / "local-assets" / (key + ext)).read_bytes()
        asset["url"] = data_url(mime, content)

    runtime = """
    <script>
    (() => {
      const assets = ASSET_DATA;
      window.gameConfig = CONFIG_DATA;
      const key = 'local-game:' + document.title;
      let state = null;
      try { state = JSON.parse(localStorage.getItem(key)); } catch {}
      window.lib = {
        getAsset: id => assets[id],
        log: console.log.bind(console),
        shouldUseTouchControls: () => matchMedia('(pointer: coarse)').matches,
        showGameParameters() {},
        getPlayerProfile: async () => null,
        getUserGameState: async () => ({state}),
        async saveUserGameState(next) {
          state = next;
          try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
        }
      };
    })();
    </script>
    """.replace("CONFIG_DATA", js(config)).replace("ASSET_DATA", js(assets))
    html = html.replace("</head>", runtime + "</head>")
    entry = '<script type="module" src="./game.js"></script>'
    if entry in html:
        # Data modules have no relative base URL. Resolve imports against the
        # original source paths and supply one shared module per path.
        imports = {}
        for path in [folder / "game.js", *sorted((folder / "src").glob("*.js"))]:
            name = path.relative_to(folder)
            def resolve(match):
                target = (name.parent / match[1]).as_posix()
                if not (folder / target).is_file():
                    raise FileNotFoundError(target)
                return 'from "local/' + target + '"'
            code = re.sub(r"""\bfrom\s+['"](\./[^'"]+)['"]""", resolve, read(name))
            imports["local/" + name.as_posix()] = data_url("text/javascript", code.encode())
        boot = '<script type="importmap">' + js({"imports": imports}) + '</script>'
        boot += """<script type="module">import "local/game.js"; window.run("play");</script>"""
        html = html.replace(entry, boot)
    else:
        html = html.replace("</body>", '<script>window.run("play");</script></body>')
    (folder / "Play.html").write_text(html, encoding="utf-8")


if __name__ == "__main__":
    import argparse
    games = ["Mine Sweeper", "Yokai Blade - Shattered Seals", "Neon Collector - MCP Test"]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("game", nargs="?", choices=games, help="Build just this game")
    selected = parser.parse_args().game
    for game in ([selected] if selected else games):
        build(Path(__file__).resolve().parent / game)
