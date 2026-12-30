# Photo branding

`brandtool.py` prints the website's RAS logo onto vests and shirts in site
photos (see its docstring). The `photo-brander` agent in `.claude/agents/`
uses it. Results go to a review folder first, never straight into `public/`.

## Logo files

`ras-logo.png` and `ras-logo-white.png` are `public/brand/ras-logo.svg` and
`public/brand/ras-logo-white.svg` rendered at 2400 px on a transparent
background. If either SVG changes, re-render them from the repo root:

```sh
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for v in ras-logo ras-logo-white; do
  printf '<html><body style="margin:0;background:transparent"><img src="file://%s/public/brand/%s.svg" style="width:2400px;height:1186px;display:block"></body></html>' "$PWD" "$v" > /tmp/$v.html
  "$CH" --headless=new --disable-gpu --allow-file-access-from-files --hide-scrollbars \
    --default-background-color=00000000 --window-size=2400,1186 \
    --screenshot="$PWD/scripts/photo-branding/$v.png" "file:///tmp/$v.html"
done
```
