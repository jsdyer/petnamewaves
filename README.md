# Pet Name Waves

[Open Pet Name Waves](https://coolcode.ca/petnamewaves/) · By Jeffrey Dyer

Look up a pet name in Toronto’s licence records. See when it peaked, compare cats with dogs and explore the favourites each year.

<!-- coolcode:guide -->
Try Luna beside Charlie and select a year to see Toronto’s favourite cat and dog names. Earlier rankings include ties. A blank means the spelling is absent from the displayed list. The current year can change.
Choose 2020 and follow Luna into Canada’s baby name history. A link shows the year and birth series it opens. If that year has no published count, the latest available year is labelled.
Browse the 2025 top 25 for each species, check shared spellings or see when Luna passed Charlie. Select a name or year in a table to open the matching chart.
<!-- /coolcode:guide -->

Choose **Max vs Luna** to compare the two histories. **Year lists** jumps to a particular year. **See shared names** matches spellings across the two full lists for that year before applying the display limit. Sort by either species and select a name to see its history. Each rank belongs to its original list. Copying a link preserves this view and sort order. The CSV still exports the selected names across years.

For each published pet spelling the app reads the matching Name Waves data file from CoolCode using its existing two-digit SHA-1 file partition. The browser checks the exact spelling locally, then offers the available national series separately. The link carries only that published name, Canada, the chosen sex at birth and year. The comparison field and settings stay behind. Without the supporting file, the licence chart remains independent.

## Sources and interpretation

Contains information licensed under the [Open Government Licence – Toronto](https://open.toronto.ca/open-data-licence/). [Animal Services](https://open.toronto.ca/dataset/licensed-dog-and-cat-names/) publishes licence counts by year. The historical XLS editions are normalized for case and spaces, stripped of blank or configured placeholder names, combined by spelling and ranked by one plus the number with a larger count. Include ties at the cutoff. The 2020-onward CSV supplies its own positions. A licence in consecutive years can represent the same pet. Current-year data are provisional. Missing names have unknown counts.

The monthly workflow checks the current CSV at 12:37 UTC on day six. Manual dispatch also refreshes. The separate inactivity guard and independent CoolCode watchdog cover pages.yml. web/data/status.json distinguishes the city refresh from the last successful import. A failed validation stops deployment. Earlier editions remain available in Git.

## Expand or customize

Change the example and suggestions in web/data/settings.json. For a new source, adjust dataset and verify its schema in scripts/refresh.py. Run python3 scripts/refresh.py for current data. To rebuild older sheets after changing historicalLimit or exclude, install xlrd 2.0.2 and run python3 scripts/refresh.py --history. Review changes in both data files. Adjust public methodology when changing exclusions or the historical cutoff. Manual dispatch is available under Actions → Browser tool → Run workflow. The watchdog GitHub App needs repository access if installed for selected repositories only.

## Build, test and publish

Use Python 3.12 and Node 24. The ordinary build requires no network. Install browser test support once with `python3 -m pip install -r tests/browser-requirements.txt` and `python3 -m playwright install chromium`.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

Commit the reviewed inputs, source, tests, tool.json and this guide. Push main with GitHub Pages set to GitHub Actions. Verify the published link and source dates. In the CoolCode hub follow docs/tool-lifecycle.md, import the guide with `python3 scripts/sync_guides.py --with-manifests --tool petnamewaves`, regenerate README and check the catalogue, Worker and watchdog registrations. Assets stay project-relative. The final build adds the shared search navigation.

## Privacy

No account, ads or saved profiles. Controls run in the browser. A shared link can include selections in its fragment. The shared counter receives aggregate tool events without the entered values. Following a source or related search opens its destination.
