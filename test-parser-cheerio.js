const cheerio = require("cheerio");
const fsMain = require("fs");

const html = fsMain.readFileSync("lh430.html", "utf-8");
const $ = cheerio.load(html);

const flights = [];

$("tr.data-row").each((i, el) => {
  const row = $(el);
  const flightHex = row.find("a.btn-playback").attr("data-flight-hex") || 
                    row.find("button.csvButton").attr("data-flight") || "";
  
  // Date td
  const dateTd = row.find("td[data-time-format]");
  const dateText = dateTd.text().trim();
  
  // Airports
  const airportTds = row.find("td.text-center-sm a");
  const depIata = $(airportTds[0]).text().replace(/[()]/g, "").trim();
  const arrIata = $(airportTds[1]).text().replace(/[()]/g, "").trim();
  
  // Aircraft
  const aircraftTd = row.find("td").eq(4); // index 4 is usually Aircraft
  const aircraft = aircraftTd.text().trim();
  
  // STD / STA
  // Departure STD is usually the 7th column (index 6) or contains data-timestamp/data-offset
  const depTd = row.find("td[data-timestamp][data-offset]").first();
  const depTimestamp = parseInt(depTd.attr("data-timestamp"), 10) || null;
  const depOffset = parseInt(depTd.attr("data-offset"), 10) || 0;
  
  // Arrival STA is usually the 9th column (index 8) or the second one with timestamp and offset
  const arrTd = row.find("td[data-timestamp][data-offset]").last();
  const arrTimestamp = parseInt(arrTd.attr("data-timestamp"), 10) || null;
  const arrOffset = parseInt(arrTd.attr("data-offset"), 10) || 0;
  
  // Status
  const statusTd = row.find("td[data-prefix]");
  const statusText = statusTd.text().trim();
  
  flights.push({
    flightHex,
    dateText,
    depIata,
    arrIata,
    aircraft,
    depTimestamp,
    depOffset,
    arrTimestamp,
    arrOffset,
    statusText
  });
});

console.log("Parsed flights count:", flights.length);
console.log("First parsed flight:", flights[0]);
console.log("Last parsed flight:", flights[flights.length - 1]);
