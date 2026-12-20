---
title: Lay Out the Building Sheet as Anchored Sections
type: adr
status: accepted
owner: team@skkuverse.com
last-updated: 2026-12-20
audience: public
---

# 0028. Lay Out the Building Sheet as Anchored Sections

> What the map tab's building sheet shows, in what order, and how a student jumps to a room. The data each section reads is `skkuverse-server/docs/decisions/0025-building-detail-floor-labels-and-facilities.md`. Read both before you change the building sheet.

## Status

Accepted 2026-12-19, by the owner. It follows the design review of the mockup "건물 시트 목업". <!-- conventions:allow-korean: the mockup's title -->

Amended 2026-12-20, by the owner, after a review on a device. The chips follow the shuttle schedule's day picker (D3). The calendar link opens a page of the building (D4). A floor row is always one line, and an expanded floor opens with a table of its facts (D6). In place of a grey band, a hairline separates the sections (D1). The sheet opens at the middle detent and tops out as a page, and its header and chip row are fixed (D2, D3).

## Context

- The sheet's main job is to help a student reach a room, usually for a class. Search already opens the sheet on the room's floor, expands it and scrolls to the room.
- A floor row says only how many rooms it has, so a reader expands floors to learn what is on them.
- The HSSC floor map is the app's strongest piece of building data, and the sheet links to it only by text.

## Decision

### D1. Sections and their order

| Order | Section | Shown when |
| --- | --- | --- |
| 1 | Header | Always |
| 2 | Anchor chips with search | Always |
| 3 | Calendar (캘린더) | The building has schedule entries this week <!-- conventions:allow-korean: the section's name --> |
| 4 | Indoor map (실내 지도) | The building is on the HSSC floor map <!-- conventions:allow-korean: the section's name --> |
| 5 | Floor guide (층별 안내) | The building has floors <!-- conventions:allow-korean: the section's name --> |
| 6 | Facilities (편의시설) | The building has facility rows <!-- conventions:allow-korean: the section's name --> |
| 7 | Accessibility (접근성) | Always <!-- conventions:allow-korean: the section's name --> |
| 8 | Building info (건물 정보) | Always, with the full description <!-- conventions:allow-korean: the section's name --> |

An empty 16 px gap with a hairline across its middle separates the sections, the line sheet's own (`stroke.neutralWeak`). A grey band is an opaque strip over the glass. The sheet's content surface is glass at every detent, because the host draws the solid fill itself at the top. Every section heading uses the same style: 17 px, bold, line height 25 px.

### D2. Header

- A hollow ring with the building's `displayNo` inside. The ring is 3 px wide, the fill is white and the number is black.
  - A building on the HSSC floor map takes its HSSC line color for the ring.
  - A building that is not on that map takes the SDS grey stroke role.
  - A building is on that map when its campus is HSSC and its name is one the map names. Each campus has a student center of that name, so the name alone is not enough.
- Then the title `<campus> <name>`, such as `인사캠 수선관`, in one style: 22 px, bold, black. The campus label gets no other size or color. <!-- conventions:allow-korean: an example title -->
- The header is the line sheet's. It is fixed above the list and never reacts to the list's scroll. As the sheet rises to its page, the title shrinks from 22 px to the page's 16 px, the ring from 30 to 26 px and the space under the header to nothing. The same `pageProgress` that drives the line sheet's header drives this one. While the detail loads, the header is the same row with only the close button, so nothing moves when the ring and title arrive. The native-tabs card has no page and keeps the full size.
- No meta line under the title.

### D3. Anchor chips and search

- The chips are `캘린더`, `실내 지도`, `층별 안내`, `편의시설`, `접근성` and `건물 정보`, with a search button first. A chip appears only when its section does. <!-- conventions:allow-korean: the chip labels -->
- A tap scrolls to the section. The row is pinned under the header, outside the list, with the line sheet's fixed hairline under it (`stroke.neutralWeak`). The chip of the section in view is black. Below the sheet's page the list is locked, so a tap moves the list through the sheet's list hold, and on the page it scrolls the list itself.
- A chip follows the shuttle schedule's day picker. When on it is a pill filled with `neutralInverted` and carries inverted text, and when off it carries plain neutral text. Every chip has a 1 pt outline, `neutralContrast` on the filled one and `neutralMuted` on the others, so the row keeps its size when the active chip moves. The search button is a chip that is never on. SDS `Chip` has no inverted fill and no plain state, so the row is drawn with `Pressable` and `Txt` under a lint exception.
- The search button turns the chip row into a field with the placeholder `어떤 강의실을 찾으시나요?` and a `취소` button. The list behind the field dims, and the keyboard opens. <!-- conventions:allow-korean: the field's copy -->
- The search covers the floor guide and the facilities only. It sends `GET /building/search?q=<query>&skkuId=<skkuId>` and draws the hits grouped by floor (server ADR 0025, D3). The app holds no matching rules.
- A tap on a room hit expands the floor and scrolls to the room. A tap on a facility hit does the same when its room is listed, and otherwise scrolls to its floor's row.
- A hit whose floor has no row in the floor guide is drawn but does not respond to a tap.
- The search button raises the sheet to its page when the sheet is below it, so the field and its hits stay above the keyboard. A sheet already on its page stays there, and closing the search does not lower it.

### D4. Calendar

- Each row has a date tile, then a title and a meta line.
- The date tile shows `오늘`, `내일` or the weekday above the day of the month. <!-- conventions:allow-korean: the tile's day words -->
- The meta line shows `<time> · <place>`, such as `오후 4시 · 61901호`. The separator is `·`, the floor label's separator too. <!-- conventions:allow-korean: an example meta line -->
- A text link `캘린더 보기 ›`, centered under the rows, opens a page of this building (`app/map/building/[skkuId]/calendar.tsx`). The page lists every occurrence the week holds for the building, grouped by day in date order, with the same row as the sheet. It reads the shared week query and adds no request. <!-- conventions:allow-korean: the link's copy -->
- The date tile is a white rounded square like the Calendar app's icon, with the day word in `critical` above and the day of the month in `neutral` below, inside a hairline. A row that is over or cancelled is muted.
- No "this week" heading.

### D5. Indoor map

- One row of the connected buildings, each a ring badge and a name, such as `(2) 법학관   (62) 수선관(별관)`. No heading for the connections. <!-- conventions:allow-korean: example building names -->
- Below the row is a 16:9 crop of the HSSC floor map, centered on the building (`BUILDING_CENTERS`), with a ⤢ icon. The whole image opens the floor map. No separate text link.

### D6. Floor guide

- Rows go from the lowest floor up, in the server's order.
- A row is always one line. The floor tile (`1F`) and the label come first, and the facility icons, the connection pill and `›` sit at the right, centered vertically. The right group never wraps. The label takes what is left and wraps to at most two lines before an ellipsis. The owner chose this on 2026-12-20, over a group that dropped to a second line.
- The label is the floor's departments joined by `·`, or the floor name when there are none (server ADR 0025, D1). There is no subtitle. In English the label is the floor name.
- Each kind of facility is a bare 16 px icon in the `neutralSubtle` role, set close and in the kind order of server ADR 0025, D2. A row draws no more than the first three, and `+N` in the same role stands for the rest. `other` has no icon, so a row never draws it. The icons are not tap targets, since a tap on the row expands the floor. The accessibility label of the group names every kind (`프린터`), not only the three drawn. <!-- conventions:allow-korean: an example label -->
- A floor with one connection shows a grey pill with an arrow and `<target name> <floor>`, such as `→ 수선관(별관) 1F`, and a tap opens that floor of the target building. A floor with two or more shows one pill, `→ 2곳` (`→ 2 places` in English), and a tap expands the floor. <!-- conventions:allow-korean: example pill copy -->
- An expanded floor starts with a small table of its facts, above its rooms. It is drawn as a table, with an outer border in `stroke.neutralWeak` and a small radius (`SdsRadius.r2`), and a hairline in `stroke.neutralSubtle` between rows and between the label column and the value column. No cell paints a fill, since the sheet is glass at its lower detents (design-usage COLOR-12). The label column has a fixed width so the values line up. Labels are `fg.neutralMuted` and values `fg.neutral`. The owner asked for explicit borders on 2026-12-20.
- The rows are data, decided in `floor-guide.rules.ts`, so a new fact about a floor is one more row there and no new view.
  - A facility kind present on the floor is one row, in the kind order of server ADR 0025, D2. The label is the kind's label with no icon, and `other` takes its own server label, one row for each label. The value is `<name> <room code>`, leaving out a name that only repeats the kind, and a kind's places are joined by `·`. A place the server sends twice is listed once. A kind with nothing to name reads `있음`, the word of the accessibility rows. <!-- conventions:allow-korean: the table's value copy -->
  - A floor with two or more connections gets a last row, `연결통로`, that lists each `<target name> <floor>` as a tap target which opens that building on that floor. A floor with one connection gets no row, since the pill on its row already opens it. <!-- conventions:allow-korean: the row's label -->
  - The facility rows are not tap targets. A floor with no facility and fewer than two connections draws no table.
- Then it lists every room, code first, in code order. The list is never cut.

### D7. Facilities

Label and value rows in the accessibility section's style, such as `프린터   1층 · 5층`. <!-- conventions:allow-korean: an example row -->

## Rejected

- **Filter chips by room kind (`공부`, `프린트`, `학과사무실`).** The room data has no kind. The anchor chips replaced them. <!-- conventions:allow-korean: the rejected chips' labels -->
- **Filtering the search on the device.** The ranking rules of `skkuverse-server/docs/decisions/0006-building-search-relevance-ranking.md` would exist twice, and the global and the in-building results could disagree. The app should only draw. Filtering on the device has one advantage, results with no network wait. The sheet gives it up and sends one request for each debounced keystroke.
- **A subtitle with the room count or the facilities on every floor row.** It doubles the row for little information.
- **A line of facility badges above the floor rows.** It read as a second chip row.
- **Labeled facility chips (`프린터`).** Next to a connection chip they cut the floor label (`미술학…`). <!-- conventions:allow-korean: the rejected chip's copy -->
- **Facility chips inside the expanded floor only.** A reader learns that a floor has a printer only after expanding it.
- **Floors from the top down.** The server's order is lowest first, and buildings are entered from the ground.
- **A "building map" button under the thumbnail.** The image is the link.

## Consequences

- The sheet reads the new detail fields of server ADR 0025. A released app ignores them.
- `onConnectionTap` passes the target floor as well as the building, so the target opens on that floor.
- The in-building search is a debounced request, like the global search, and both read the 500 ms wait from `SEARCH_DEBOUNCE_MS` (`apps/mobile/src/features/map/building/building.constants.ts`). The sheet never sends the query to analytics.
- The anchor chip tap and the in-building search have their own analytics events (`docs/explanation/analytics.md`). A facility icon chip is not a tap target, and a tap on the row expands the floor.
- Each facility kind takes its icon from `phosphor-react-native`, the app's icon set. Where no icon fits exactly, as with the vending machine, the closest one stands in.
- The floor guide lists every calendar entry of the building inline, since the full list shows only the nearest few of each building, so a cap here would leave the rest unreachable.
