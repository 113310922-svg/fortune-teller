(function() {
  let ticketRecords = [];
  let allStations = [];
  let stationEnMap = {};
  let stationRelFormosaDist = {};
  let fareTierRules = [];

  const NORTH_EXTENSION = {
    R19:  { en: "Nanzih Technology Industrial Park", deltaFromR18: 1.30 },
    R20:  { en: "Houjing",                           deltaFromR18: 2.32 },
    R21:  { en: "Metropolitan Park",                 deltaFromR18: 3.39 },
    R22:  { en: "Cingpu",                            deltaFromR18: 5.08 },
    R22A: { en: "Ciaotou Sugar Refinery",            deltaFromR18: 6.17 },
    R23:  { en: "Ciaotou Station",                   deltaFromR18: 7.03 },
    R24:  { en: "Kaohsiung Medical University Gangshan Hospital", deltaFromR18: 9.43 },
    RK1:  { en: "Gangshan Station",                  deltaFromR18: 10.82 }
  };

  // 由「捷運部分站點時刻.xlsx」擷取之關鍵錨點站真實時刻表（R6、R9、R16）
  const EXTRA_ANCHORS = {
    weekday: {
      red_up: {
        R6:  ["06:03","06:11","06:19","06:27","06:35","06:40","06:45","06:50","06:54","06:58","07:02","07:06","07:10","07:15","07:19","07:24","07:29","07:34","07:39","07:44","07:49","07:53","07:57","08:01","08:05","08:09","08:13","08:19","08:24","08:30","08:36","08:43","08:49","08:55","09:02","09:09","09:16","09:20","09:25","09:32","09:40","09:48","09:56","10:04","10:12","10:20","10:28","10:36","10:44","10:52","11:00","11:08","11:16","11:24","11:32","11:40","11:48","11:56","12:04","12:12","12:20","12:28","12:36","12:44","12:52","13:00","13:08","13:16","13:24","13:32","13:40","13:48","13:56","14:04","14:12","14:20","14:28","14:36","14:44","14:52","15:00","15:08","15:16","15:24","15:32","15:40","15:48","15:56","16:04","16:12","16:20","16:28","16:33","16:38","16:42","16:46","16:51","16:55","17:00","17:04","17:09","17:13","17:18","17:22","17:27","17:31","17:36","17:40","17:45","17:49","17:54","17:58","18:03","18:07","18:12","18:16","18:21","18:25","18:30","18:34","18:40","18:46","18:54","19:02","19:08","19:14","19:18","19:24","19:29","19:34","19:40","19:48","19:56","20:04","20:12","20:20","20:28","20:36","20:44","20:52","21:00","21:08","21:16","21:24","21:32","21:40","21:48","21:56","22:04","22:12","22:20","22:28","22:36","22:44","22:52","23:00","23:08","23:28","23:48","24:10"],
        R9:  ["05:56","06:09","06:17","06:25","06:33","06:41","06:46","06:51","06:56","07:01","07:06","07:11","07:16","07:20","07:24","07:27","07:31","07:36","07:40","07:44","07:48","07:53","07:57","08:01","08:05","08:09","08:13","08:17","08:22","08:28","08:33","08:39","08:45","08:52","08:58","09:04","09:11","09:18","09:25","09:29","09:34","09:41","09:49","09:57","10:05","10:13","10:21","10:29","10:37","10:45","10:53","11:01","11:09","11:17","11:25","11:33","11:41","11:49","11:57","12:05","12:13","12:21","12:29","12:37","12:45","12:53","13:01","13:09","13:17","13:25","13:33","13:41","13:49","13:57","14:05","14:13","14:21","14:29","14:37","14:45","14:53","15:01","15:09","15:17","15:25","15:33","15:41","15:49","15:57","16:05","16:13","16:21","16:29","16:37","16:42","16:47","16:51","16:55","17:00","17:04","17:09","17:13","17:18","17:22","17:27","17:31","17:36","17:40","17:45","17:49","17:54","17:58","18:03","18:07","18:12","18:16","18:21","18:25","18:30","18:34","18:39","18:43","18:49","18:55","19:03","19:11","19:17","19:23","19:27","19:33","19:38","19:43","19:49","19:57","20:05","20:13","20:21","20:29","20:37","20:45","20:53","21:01","21:09","21:17","21:25","21:33","21:41","21:49","21:57","22:05","22:13","22:21","22:29","22:37","22:45","22:53","23:01","23:09","23:17","23:22","23:29","23:44","23:59","24:18"],
        R16: ["06:10","06:23","06:31","06:39","06:47","06:55","07:00","07:05","07:10","07:14","07:18","07:22","07:26","07:30","07:34","07:38","07:44","07:49","07:54","07:59","08:04","08:09","08:13","08:17","08:21","08:25","08:29","08:33","08:39","08:44","08:50","08:56","09:03","09:09","09:15","09:22","09:29","09:36","09:40","09:45","09:52","10:00","10:08","10:16","10:24","10:32","10:40","10:48","10:56","11:04","11:12","11:20","11:28","11:36","11:44","11:52","12:00","12:08","12:16","12:24","12:32","12:40","12:48","12:56","13:04","13:12","13:20","13:28","13:36","13:44","13:52","14:00","14:08","14:16","14:24","14:32","14:40","14:48","14:56","15:04","15:12","15:20","15:28","15:36","15:44","15:52","16:00","16:08","16:16","16:24","16:32","16:40","16:48","16:53","16:58","17:02","17:06","17:11","17:15","17:20","17:24","17:29","17:33","17:38","17:42","17:47","17:51","17:56","18:00","18:05","18:09","18:14","18:18","18:23","18:27","18:32","18:36","18:41","18:45","18:50","18:54","19:00","19:06","19:14","19:22","19:28","19:34","19:38","19:44","19:49","19:54","20:00","20:08","20:16","20:24","20:32","20:40","20:48","20:56","21:04","21:12","21:20","21:28","21:36","21:44","21:52","22:00","22:08","22:16","22:24","22:32","22:40","22:48","22:56","23:04","23:12","23:20","23:28","23:48","24:08","24:33"]
      }
    }
  };

  function parseRelaxedJsonArray(rawText) {
    const start = rawText.indexOf("[");
    const end = rawText.lastIndexOf("]");
    if (start === -1 || end === -1 || end <= start) return null;
    let jsonStr = rawText.substring(start, end + 1);
    jsonStr = jsonStr.replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(jsonStr);
  }

  function isStationOnOriginBranch(originId, targetId) {
    const mRedIdx = 16;   // R10
    const mOrangeIdx = 3; // O5
    const rOrigIdx = KRTC_DATA.redLine.findIndex(s => s.id === originId);
    const oOrigIdx = KRTC_DATA.orangeLine.findIndex(s => s.id === originId);
    const rTargIdx = KRTC_DATA.redLine.findIndex(s => s.id === targetId);
    const oTargIdx = KRTC_DATA.orangeLine.findIndex(s => s.id === targetId);

    if (oOrigIdx !== -1 && oTargIdx !== -1) {
      return (oOrigIdx < mOrangeIdx && oTargIdx < mOrangeIdx) ||
             (oOrigIdx > mOrangeIdx && oTargIdx > mOrangeIdx);
    }
    if (rOrigIdx !== -1 && rTargIdx !== -1) {
      return (rOrigIdx < mRedIdx && rTargIdx < mRedIdx) ||
             (rOrigIdx > mRedIdx && rTargIdx > mRedIdx);
    }
    return false;
  }

  function analyzeTicketData(records) {
    const tierMap = new Map();
    const originGroups = {};

    records.forEach(rec => {
      if (!rec || typeof rec !== "object") return;
      if (rec.OriginStationID && rec.OriginStationName && rec.OriginStationName.En) {
        stationEnMap[rec.OriginStationID] = String(rec.OriginStationName.En).trim();
      }
      if (rec.DestinationStationID && rec.DestinationStationName && rec.DestinationStationName.En) {
        stationEnMap[rec.DestinationStationID] = String(rec.DestinationStationName.En).trim();
      }

      if (rec.OriginStationID && rec.DestinationStationID && typeof rec.TravelDistance === "number") {
        if (!originGroups[rec.OriginStationID]) originGroups[rec.OriginStationID] = {};
        originGroups[rec.OriginStationID][rec.DestinationStationID] = rec.TravelDistance;
        originGroups[rec.OriginStationID][rec.OriginStationID] = 0;
      }

      if (Array.isArray(rec.Fares)) {
        const getP = (tType, fClass) => {
          const f = rec.Fares.find(x => x.TicketType === tType && x.FareClass === fClass);
          return f ? f.Price : null;
        };
        const full = getP(1, 1) ?? 20;
        const cardFull = getP(3, 1) ?? full;
        const half = getP(1, 7) ?? getP(3, 7) ?? getP(1, 4) ?? getP(3, 5) ?? Math.floor(full / 2);
        const child = getP(1, 8) ?? getP(3, 8) ?? Math.floor(full * 0.8);

        if (!tierMap.has(full)) {
          tierMap.set(full, { full, cardFull, half, child });
        }
      }
    });

    if (stationEnMap["O5"] && !stationEnMap["R10"]) stationEnMap["R10"] = stationEnMap["O5"];
    if (stationEnMap["R10"] && !stationEnMap["O5"]) stationEnMap["O5"] = stationEnMap["R10"];

    fareTierRules = Array.from(tierMap.values()).sort((a, b) => a.full - b.full);

    let bestOrigin = null;
    let maxCount = 0;
    for (const [origId, destMap] of Object.entries(originGroups)) {
      const count = Object.keys(destMap).length;
      if (count > maxCount) {
        maxCount = count;
        bestOrigin = origId;
      }
    }

    if (bestOrigin) {
      const dMap = originGroups[bestOrigin];
      const distOriginToFormosa = dMap["O5"] ?? dMap["R10"] ?? 0;

      for (const [stId, distFromOrigin] of Object.entries(dMap)) {
        if (stId === "O5" || stId === "R10") {
          stationRelFormosaDist["O5"] = 0;
          stationRelFormosaDist["R10"] = 0;
        } else {
          const isSameBranch = isStationOnOriginBranch(bestOrigin, stId);
          if (isSameBranch) {
            stationRelFormosaDist[stId] = Number(Math.abs(distOriginToFormosa - distFromOrigin).toFixed(4));
          } else {
            stationRelFormosaDist[stId] = Number((distFromOrigin - distOriginToFormosa).toFixed(4));
          }
        }
      }
    }

    const r18RelDist = stationRelFormosaDist["R18"] ?? 9.13;
    for (const [stId, info] of Object.entries(NORTH_EXTENSION)) {
      if (!stationEnMap[stId]) stationEnMap[stId] = info.en;
      if (typeof stationRelFormosaDist[stId] !== "number") {
        stationRelFormosaDist[stId] = Number((r18RelDist + info.deltaFromR18).toFixed(4));
      }
    }
  }

  async function loadTicketData() {
    try {
      const res = await fetch("./krtc-ticket.js");
      if (!res.ok) return;
      const text = await res.text();
      const parsed = parseRelaxedJsonArray(text);
      if (Array.isArray(parsed) && parsed.length > 0) {
        ticketRecords = parsed;
        analyzeTicketData(ticketRecords);
      }
    } catch (err) {
      console.error("讀取 krtc-ticket.js 失敗:", err);
    }
  }

  function calculateExactDistance(sObj, eObj) {
    const directRec = ticketRecords.find(
      r => (r.OriginStationID === sObj.id && r.DestinationStationID === eObj.id) ||
           (r.OriginStationID === eObj.id && r.DestinationStationID === sObj.id)
    );
    if (directRec && typeof directRec.TravelDistance === "number") {
      return directRec.TravelDistance;
    }

    const dS = stationRelFormosaDist[sObj.id];
    const dE = stationRelFormosaDist[eObj.id];

    if (typeof dS === "number" && typeof dE === "number") {
      if (sObj.line === eObj.line) {
        const mIdx = sObj.line === "red" ? 16 : 3;
        const sSide = sObj.lineIdx - mIdx;
        const eSide = eObj.lineIdx - mIdx;
        const dist = (sSide * eSide >= 0) ? Math.abs(dS - dE) : (dS + dE);
        return Number(dist.toFixed(2));
      } else {
        return Number((dS + dE).toFixed(2));
      }
    }
    return 0;
  }

  function calculateAllFares(sObj, eObj, distanceKm) {
    const directRec = ticketRecords.find(
      r => (r.OriginStationID === sObj.id && r.DestinationStationID === eObj.id) ||
           (r.OriginStationID === eObj.id && r.DestinationStationID === sObj.id)
    );
    if (directRec && Array.isArray(directRec.Fares)) {
      const getP = (tType, fClass) => {
        const f = directRec.Fares.find(x => x.TicketType === tType && x.FareClass === fClass);
        return f ? f.Price : null;
      };
      const full = getP(1, 1) ?? 20;
      return {
        full,
        cardFull: getP(3, 1) ?? full,
        half: getP(1, 7) ?? getP(3, 7) ?? getP(1, 4) ?? Math.floor(full / 2),
        child: getP(1, 8) ?? getP(3, 8) ?? Math.floor(full * 0.8)
      };
    }

    let fullFare = 20;
    if (distanceKm <= 5.0) fullFare = 20;
    else if (distanceKm <= 7.0) fullFare = 25;
    else if (distanceKm <= 9.0) fullFare = 30;
    else if (distanceKm <= 11.0) fullFare = 35;
    else if (distanceKm <= 13.0) fullFare = 40;
    else if (distanceKm <= 15.0) fullFare = 45;
    else if (distanceKm <= 17.0) fullFare = 50;
    else if (distanceKm <= 20.0) fullFare = 55;
    else fullFare = 60;

    const matchedRule = fareTierRules.find(r => r.full === fullFare);
    if (matchedRule) {
      return {
        full: matchedRule.full,
        cardFull: matchedRule.cardFull,
        half: matchedRule.half,
        child: matchedRule.child
      };
    }
    return {
      full: fullFare,
      cardFull: fullFare,
      half: Math.floor(fullFare / 2),
      child: Math.floor(fullFare * 0.8)
    };
  }

  function parseMinutes(tStr) {
    const [h, m] = tStr.split(":").map(Number);
    return h * 60 + m;
  }

  function formatTime(mins) {
    const h = Math.floor(mins / 60) % 24;
    const m = mins % 60;
    return String(h).padStart(2, '0') + ":" + String(m).padStart(2, '0');
  }

  function getOffset(stObj, isRed, isDown) {
    return isRed
      ? (isDown ? stObj.timeDown : stObj.timeUp)
      : (isDown ? stObj.timeToDaliao : stObj.timeToHamasen);
  }

  // 核心升級：自動尋找距離出發站最近的錨點站真實時刻表來推算
  function findNextTrainByNearestAnchor(sObj, isRed, isDown, lineKey, dayType, targetDepMins, timetables) {
    const candidates = [];
    const targetOffset = getOffset(sObj, isRed, isDown);

    // 1. 原本 krtc-data.js 內的端點與美麗島錨點
    if (isRed) {
      candidates.push({ id: isDown ? "RK1" : "R3", offset: 0, list: timetables[lineKey] || [] });
      candidates.push({ id: "R10", offset: getOffset(KRTC_DATA.redLine[16], true, isDown), list: timetables[isDown ? "formosa_red_down" : "formosa_red_up"] || [] });
    } else {
      candidates.push({ id: isDown ? "O1" : "OT1", offset: 0, list: timetables[lineKey] || [] });
      candidates.push({ id: "O5", offset: getOffset(KRTC_DATA.orangeLine[3], false, isDown), list: timetables[isDown ? "formosa_orange_up" : "formosa_orange_down"] || [] });
    }

    // 2. 額外匯入的高精度錨點站（R6 凱旋、R9 中央公園、R16 左營）
    const extraGroup = EXTRA_ANCHORS[dayType] && EXTRA_ANCHORS[dayType][lineKey];
    if (extraGroup) {
      const lineArr = isRed ? KRTC_DATA.redLine : KRTC_DATA.orangeLine;
      for (const [anchorId, list] of Object.entries(extraGroup)) {
        const aObj = lineArr.find(x => x.id === anchorId);
        if (aObj && Array.isArray(list) && list.length > 0) {
          candidates.push({ id: anchorId, offset: getOffset(aObj, isRed, isDown), list });
        }
      }
    }

    // 依距離目標站「時間差絕對值」由小到大排序（0 分鐘差＝該站本人，最優先）
    candidates.sort((a, b) => Math.abs(targetOffset - a.offset) - Math.abs(targetOffset - b.offset));

    const bestAnchor = candidates[0];
    const delta = targetOffset - bestAnchor.offset;

    for (let tStr of bestAnchor.list) {
      const stationDepMin = parseMinutes(tStr) + delta;
      if (stationDepMin >= targetDepMins) {
        return { depMin: stationDepMin, anchorId: bestAnchor.id, delta };
      }
    }
    return null;
  }

  function findNextTwoTrainsFromFormosa(formosaKey, targetDepMins, timetables) {
    const list = timetables[formosaKey] || [];
    const results = [];
    for (let tStr of list) {
      const depMin = parseMinutes(tStr);
      if (depMin >= targetDepMins) {
        results.push(depMin);
        if (results.length === 2) break;
      }
    }
    return results;
  }

  function buildStationDropdowns() {
    const startSelect = document.getElementById("startStation");
    const endSelect = document.getElementById("endStation");
    startSelect.innerHTML = "";
    endSelect.innerHTML = "";
    allStations = [];

    KRTC_DATA.redLine.forEach((st, idx) => {
      allStations.push({ ...st, enName: stationEnMap[st.id] || "", line: "red", lineIdx: idx });
    });
    KRTC_DATA.orangeLine.forEach((st, idx) => {
      allStations.push({ ...st, enName: stationEnMap[st.id] || "", line: "orange", lineIdx: idx });
    });

    allStations.forEach((st, idx) => {
      const label = st.enName ? `${st.name} (${st.enName})` : st.name;
      startSelect.add(new Option(label, idx));
      endSelect.add(new Option(label, idx));
    });

    startSelect.selectedIndex = 25; // O1 哈瑪星
    endSelect.selectedIndex = 16;   // R10 美麗島
  }

  function calculateRoute() {
    const dayType = document.querySelector('input[name="dayType"]:checked').value;
    const timetables = KRTC_DATA.timetables[dayType] || KRTC_DATA.timetables.weekday;

    const sObj = allStations[document.getElementById("startStation").value];
    const eObj = allStations[document.getElementById("endStation").value];
    const depTimeStr = document.getElementById("depTime").value;

    if (sObj.id === eObj.id || (sObj.line !== eObj.line && ((sObj.id === "R10" && eObj.id === "O5") || (sObj.id === "O5" && eObj.id === "R10")))) {
      alert("出發站與到達站相同或為同站轉乘！");
      return;
    }
    if (!depTimeStr) {
      alert("請選擇預計出發時間！");
      return;
    }

    const userMins = parseMinutes(depTimeStr);
    const resultBox = document.getElementById("result");
    const transferDetail = document.getElementById("transferDetail");

    const dayLabelMap = {
      weekday: '📅 平常日',
      holiday: '🏖️ 假日前一日',
      saturday: '📅 週六',
      sunday: '📅 週日'
    };
    const dayLabel = dayLabelMap[dayType] || '📅 平常日';

    const sLabel = sObj.enName ? `${sObj.name} (${sObj.enName})` : sObj.name;
    const eLabel = eObj.enName ? `${eObj.name} (${eObj.enName})` : eObj.name;
    document.getElementById("stationSummary").innerText = `${sLabel} ➔ ${eLabel}`;

    const exactDist = calculateExactDistance(sObj, eObj);
    const fares = calculateAllFares(sObj, eObj, exactDist);

    document.getElementById("fareFull").innerText = fares.full === fares.cardFull
      ? `${fares.full} 元`
      : `單程 ${fares.full} 元 / 電子票證 ${fares.cardFull} 元`;
    document.getElementById("fareChild").innerText = `${fares.child} 元`;
    document.getElementById("fareHalf").innerText = `${fares.half} 元`;

    if (sObj.line === eObj.line) {
      const isRed = sObj.line === "red";
      const isDown = sObj.lineIdx < eObj.lineIdx;
      const lineKey = isRed ? (isDown ? "red_down" : "red_up") : (isDown ? "orange_up" : "orange_down");

      const startOffset = getOffset(sObj, isRed, isDown);
      const endOffset = getOffset(eObj, isRed, isDown);
      const dirName = isRed ? (isDown ? "下行 (往小港)" : "上行 (往岡山車站)") : (isDown ? "上行 (往大寮)" : "下行 (往哈瑪星)");
      const rideDuration = endOffset - startOffset;
      const stopCount = Math.abs(eObj.lineIdx - sObj.lineIdx);

      const found = findNextTrainByNearestAnchor(sObj, isRed, isDown, lineKey, dayType, userMins, timetables);
      if (!found) {
        alert("您選擇的時間已過今日末班車！");
        return;
      }

      document.getElementById("routeType").innerHTML = `直達車（${dirName}） <span style="font-size:13px;color:#888;">${dayLabel}</span>`;
      document.getElementById("trainDep").innerText = formatTime(found.depMin);
      document.getElementById("trainArr").innerText = formatTime(found.depMin + rideDuration);
      document.getElementById("duration").innerText = rideDuration + " 分鐘";
      document.getElementById("distance").innerText = exactDist.toFixed(2) + " 公里";
      document.getElementById("stopCount").innerText = stopCount + " 站";
      transferDetail.style.display = "none";
    } else {
      const isStartRed = sObj.line === "red";
      const mRedIdx = 16, mOrangeIdx = 3;
      const formosaRed = KRTC_DATA.redLine[mRedIdx];
      const formosaOrange = KRTC_DATA.orangeLine[mOrangeIdx];
      const formosaObj = isStartRed ? allStations[mRedIdx] : allStations[25 + mOrangeIdx];

      const isSeg1Down = isStartRed ? (sObj.lineIdx < mRedIdx) : (sObj.lineIdx < mOrangeIdx);
      const seg1Key = isStartRed ? (isSeg1Down ? "red_down" : "red_up") : (isSeg1Down ? "orange_up" : "orange_down");

      const seg1StartOffset = getOffset(sObj, isStartRed, isSeg1Down);
      const seg1FormosaOffset = getOffset(isStartRed ? formosaRed : formosaOrange, isStartRed, isSeg1Down);

      const seg1DirName = isStartRed ? (isSeg1Down ? "下行 (往小港)" : "上行 (往岡山車站)") : (isSeg1Down ? "上行 (往大寮)" : "下行 (往哈瑪星)");
      const seg1Stops = Math.abs((isStartRed ? mRedIdx : mOrangeIdx) - sObj.lineIdx);
      const seg1Ride = seg1FormosaOffset - seg1StartOffset;
      const seg1Dist = calculateExactDistance(sObj, formosaObj);

      const found1 = findNextTrainByNearestAnchor(sObj, isStartRed, isSeg1Down, seg1Key, dayType, userMins, timetables);
      if (!found1) {
        alert("您選擇的時間已過第一段路線末班車！");
        return;
      }
      const seg1DepMin = found1.depMin;
      const seg1ArrMin = seg1DepMin + seg1Ride;
      const minTransferTime = seg1ArrMin + 3;

      const isSeg2Down = isStartRed ? (mOrangeIdx < eObj.lineIdx) : (mRedIdx < eObj.lineIdx);
      const formosaKey = !isStartRed ? (isSeg2Down ? "formosa_red_down" : "formosa_red_up") : (isSeg2Down ? "formosa_orange_up" : "formosa_orange_down");
      const seg2DirName = !isStartRed ? (isSeg2Down ? "下行 (往小港)" : "上行 (往岡山車站)") : (isSeg2Down ? "上行 (往大寮)" : "下行 (往哈瑪星)");

      const seg2FormosaOffset = getOffset(!isStartRed ? formosaRed : formosaOrange, !isStartRed, isSeg2Down);
      const seg2EndOffset = getOffset(eObj, !isStartRed, isSeg2Down);

      const seg2Stops = Math.abs(eObj.lineIdx - (isStartRed ? mOrangeIdx : mRedIdx));
      const seg2Ride = seg2EndOffset - seg2FormosaOffset;
      const seg2Dist = calculateExactDistance(formosaObj, eObj);

      const seg2DepTrains = findNextTwoTrainsFromFormosa(formosaKey, minTransferTime, timetables);
      if (seg2DepTrains.length === 0) {
        alert("抵達美麗島後已無銜接的第二段末班車！");
        return;
      }

      const seg2DepMin1 = seg2DepTrains[0];
      const seg2ArrMin1 = seg2DepMin1 + seg2Ride;
      const totalDuration1 = seg2ArrMin1 - seg1DepMin;
      const totalStops = seg1Stops + seg2Stops;
      const formosaEn = stationEnMap["R10"] || "Formosa Boulevard";

      document.getElementById("routeType").innerHTML = `轉乘行程 <span class="transfer-tag">美麗島轉乘</span> <span style="font-size:13px;color:#888;">${dayLabel}</span>`;
      document.getElementById("trainDep").innerText = formatTime(seg1DepMin);
      document.getElementById("trainArr").innerText = formatTime(seg2ArrMin1);
      document.getElementById("duration").innerText = totalDuration1 + " 分鐘 (含轉乘)";
      document.getElementById("distance").innerText = exactDist.toFixed(2) + " 公里";
      document.getElementById("stopCount").innerText = `${totalStops} 站（第一段 ${seg1Stops} 站 ＋ 第二段 ${seg2Stops} 站）`;

      let detailHTML = `
        <strong>第一段：</strong>${sLabel} → 美麗島 (${formosaEn})<br>
        • 方向：${seg1DirName}（經過 <strong>${seg1Stops}</strong> 站）<br>
        • 距離：<strong>${seg1Dist.toFixed(2)} 公里</strong><br>
        • 出發/抵達：<strong>${formatTime(seg1DepMin)}</strong> 發車，於 <strong>${formatTime(seg1ArrMin)}</strong> 抵達美麗島<br>
        <hr style="border:0; border-top:1px solid #d0e3ff; margin:8px 0;">
        <strong>第二段轉乘：</strong>美麗島 (${formosaEn}) → ${eLabel}<br>
        • 方向：${seg2DirName}（經過 <strong>${seg2Stops}</strong> 站）<br>
        • 距離：<strong>${seg2Dist.toFixed(2)} 公里</strong><br>
        • 轉乘時間：預留 3 分鐘（最早可搭乘 ${formatTime(minTransferTime)} 以後班次）<br>
        • <strong>【首選班次】</strong>美麗島發車 <strong>${formatTime(seg2DepMin1)}</strong> → 抵達 ${eObj.name}（<strong>${formatTime(seg2ArrMin1)}</strong>）
      `;
      if (seg2DepTrains.length > 1) {
        const seg2DepMin2 = seg2DepTrains[1];
        const seg2ArrMin2 = seg2DepMin2 + seg2Ride;
        detailHTML += `
          <div class="alt-option">
            • <strong>【備選班次】</strong>美麗島發車 <strong>${formatTime(seg2DepMin2)}</strong> → 抵達 ${eObj.name}（<strong>${formatTime(seg2ArrMin2)}</strong>）
          </div>
        `;
      }
      transferDetail.innerHTML = detailHTML;
      transferDetail.style.display = "block";
    }

    resultBox.style.display = "block";
  }

  window.addEventListener("DOMContentLoaded", async () => {
    // 1. 先檢查 KRTC_DATA 是否成功載入
    if (typeof KRTC_DATA === "undefined") {
      alert("錯誤：找不到 krtc-data.js 資料，請檢查檔案名稱與語法是否完整！");
      return;
    }

    // 2. 先建立中文站名下拉選單（不等票價檔 fetch 完成，確保選單一定有東西）
    buildStationDropdowns();

    const now = new Date();
    document.getElementById("depTime").value =
      String(now.getHours()).padStart(2, '0') + ":" + String(now.getMinutes()).padStart(2, '0');

    document.getElementById("calcBtn").addEventListener("click", calculateRoute);

    const radioButtons = document.querySelectorAll('input[name="dayType"]');
    const labels = document.querySelectorAll('.date-selector label');
    radioButtons.forEach((radio, idx) => {
      radio.addEventListener('change', function() {
        labels.forEach(l => l.classList.remove('active'));
        if (this.checked) labels[idx].classList.add('active');
        if (document.getElementById("result").style.display === "block") calculateRoute();
      });
    });

    // 3. 背景載入票價與英文站名，完成後自動更新下拉選單文字（保留原本選取的站點）
    await loadTicketData();
    const sVal = document.getElementById("startStation").value;
    const eVal = document.getElementById("endStation").value;
    buildStationDropdowns();
    document.getElementById("startStation").value = sVal;
    document.getElementById("endStation").value = eVal;
  });
})();
```[cite: 10]
