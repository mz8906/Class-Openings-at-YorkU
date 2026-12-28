# Class Openings at YorkU

A Chrome extension that checks York University's Visual Schedule Builder (VSB) for open seats.

This first version checks one course, EECS 4422 in Winter 2027, when you click **Check now**. Scheduled checks, notifications and an options page come next.

## Install

1. Sign in to [VSB](https://schedulebuilder.yorku.ca/vsb/) in Chrome.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `extension` folder.
4. Click the Class Openings icon, then **Check now**.

The extension uses your signed-in Chrome session. It never reads or saves your cookies.

## How VSB works

- The request goes to `/vsb/getclassdata.jsp` with `term`, `course_0_0`, `nouser=1`, `t` and `e`.
- `t` is the number of minutes since 1970, modulo 1000. `e` is `t%3 + t%19 + t%42`. VSB checks both.
- `ssid` separates Fall (`2026070`) from Winter (`2026087`) inside the same term.
- `os` is the number of open seats. `-1` means unknown.
- Each `selection` is one way to take the course, such as a lecture with a lab. It counts as open only when every part has a seat.
- When you are signed out, VSB redirects to the York login page.

## Tests

With Node 22 or later, run `npm test`. There is nothing to install.
