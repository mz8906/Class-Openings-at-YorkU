// Same layout as a real VSB response, with adjustable seat counts.
const block = (key, disp, os) =>
  `<block type="${disp.split(" ")[0]}" key="${key}" os="${os}" ws="0" disp="${disp}" usn="M" teacher="A &amp; B" loos=""/>`;

const option = (ssid, blocks) => {
  const key = `--${ssid}_${blocks.map((b) => b[0]).join("_")}--`;
  return `  <uselection key="${key}" courseKey="1">
   <selection key="${key}" ssid="${ssid}" credits="3.0">
    ${blocks.map((b) => block(...b)).join("\n    ")}
   </selection>
  </uselection>`;
};

export function sample({ lect = 0, lab1 = 0, lab2 = 0, errors = "" } = {}) {
  return `<?xml version="1.0" encoding="UTF-8" ?>

<addcourse>
<errors>
${errors}
</errors>
<classdata date="1789056125609">
 <course key="LE-EECS-4422-3.00-EN-" title="Computer Vision" desc="Uses &quot;images&quot;.">
${option("2026070", [["V14K01", "Lect 01", -1], ["V14K02", "Lab 01", -1]])}
${option("2026087", [["Z61T01", "Lect 01", lect], ["Z61T02", "Lab 01", lab1]])}
${option("2026087", [["Z61T01", "Lect 01", lect], ["Z61T03", "Lab 02", lab2]])}
 </course>
</classdata>
</addcourse>`;
}
