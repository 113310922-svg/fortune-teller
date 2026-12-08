(function() {
  let ticketRecords = [];
  let allStations = [];
  let stationEnMap = {};
  let stationRelFormosaDist = {};
  let fareTierRules = [];

  function updateStatusBar(ok, text, showPicker) {
    const bar = document.getElementById("ticketStatusBar");
    const txt = document.getElementById("ticketStatusText");
    const fileLabel = document.getElementById("manualFileLabel");
    if (!bar || !txt) return;
    bar.className = "status-bar " + (ok ? "ok" : "warn");
    txt.innerText = text;
    if (fileLabel) fileLabel.style.display = showPicker ? "inline-block" : "none";
  }

  function detectGlobalTicketArray() {
    if (Array.isArray(window.KRTC_TICKET) && window.KRTC_TICKET.length > 0) {
      return window.KRTC_TICKET;
    }
    for (const key of Object.keys(window)) {
      try {
        const val = window[key];
        if (Array.isArray(val) && val.length > 0 && val[0] && val[0].OriginStationID && val[0].Fares) {
          return val;
        }
      } catch (e) {}
    }
    return null;
  }

  // 容錯解析：自動過濾開頭雜訊（如）並清除物件/陣列結尾多餘逗號
  function parseRelaxedJsonArray(rawText) {
    const cleanedText = rawText.replace(/\/gi, "");
    const start = cleanedText.indexOf("[");
    const end = cleanedText.lastIndexOf("]");
    if (start === -1 || end === -1 || end <= start) {
      throw new Error("檔案內找不到有效的 [ ... ] 陣列結構");
    }
    let jsonStr = cleanedText.substring(start, end + 1);
    jsonStr = jsonStr.replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(jsonStr);
  }

  function isStationOnOriginBranch(originId, targetId) {
    if (typeof KRTC_DATA === "undefined") return false;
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

  function analyzeTicketSeedData(records) {
    const tierMap = new Map();
    const originGroups = {};

    records.forEach(rec => {
      if (!rec || typeof rec !== "object") return;
      if (rec.OriginStationID && rec.OriginStationName?.En) {
        stationEnMap[rec.OriginStationID] = String(rec.OriginStationName.En).trim();
      }
      if (rec.DestinationStationID && rec.DestinationStationName?.En) {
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
          const isSameBranchAsOrigin = isStationOnOriginBranch(bestOrigin, stId);
          if (isSameBranchAsOrigin) {
            stationRelFormosaDist[stId] = Number(Math.abs(distOriginToFormosa - distFromOrigin).toFixed(4));
          } else {
            stationRelFormosaDist[stId] = Number((distFromOrigin - distOriginToFormosa).toFixed(4));
          }
        }
      }
    }
  }

  function applyTicketRecords(data) {
    if (!Array.isArray(data) || data.length === 0) return false;
    ticketRecords = data;
    stationEnMap = {};
    stationRelFormosaDist = {};
    fareTierRules = [];
    analyzeTicketSeedData(ticketRecords);

    const enCount = Object.keys(stationEnMap).length;
    updateStatusBar(true, `✅ 已成功讀取 krtc-ticket.js（共 ${ticketRecords.length} 筆，解析 ${enCount} 站中英文與距離）`, false);
    return true;
  }

  async function loadTicketData() {
    try {
      const globalData = detectGlobalTicketArray();
      if (globalData && applyTicketRecords(globalData)) return;

      const res = await fetch("./krtc-ticket.js?v=" + Date.now());
      if (!res.ok) {
        updateStatusBar(false, `❌ 找不到 krtc-ticket.js (HTTP ${res.status})，請確認檔名大小寫或手動選取`, true);
        return;
      }
      const text = await res.text();
      if (text.trim().startsWith("<")) {
        updateStatusBar(false, "❌ 讀到 HTML 而非資料檔（krtc-ticket.js 路徑不存在），請手動選取", true);
        return;
      }
      const parsed = parseRelaxedJsonArray(text);
      if (!applyTicketRecords(parsed)) {
        updateStatusBar(false, "❌ krtc-ticket.js 內容為空陣列", true);
      }
    } catch (err) {
      updateStatusBar(false, `⚠️ 讀取失敗（${err.message}），請點右側手動選取 krtc-ticket.js`, true);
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

  function findNextTrain(lineKey, startOffset, targetDepMins, timetables) {
    const list = timetables[lineKey] || [];
    for (let tStr of list) {
      const stationDepMin = parseMinutes(tStr) + startOffset;
      if (stationDepMin >= targetDepMins) return stationDepMin;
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
    if (typeof KRTC_DATA === "undefined") {
      updateStatusBar(false, "❌ 找不到 krtc-data.js（KRTC_DATA 未載入），請確認檔名大小寫！", false);
      return;
    }
    const startSelect = document.getElementById("startStation");
    const endSelect = document.getElementById("endStation");
    const prevStart = startSelect.selectedIndex >= 0 ? startSelect.selectedIndex : 25;
    const prevEnd = endSelect.selectedIndex >= 0 ? endSelect.selectedIndex : 16;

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

    startSelect.selectedIndex = prevStart;
    endSelect.selectedIndex = prevEnd;
  }

  function calculateRoute() {
    if (ticketRecords.length === 0) {
      alert("尚未載入 krtc-ticket.js 資料！");
      return;
    }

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
      const startOffset = isRed ? (isDown ? sObj.time : (50 - sObj.time)) : (isDown ? sObj.time : (24 - sObj.time));
      const dirName = isRed ? (isDown ? "下行 (往小港)" : "上行 (往岡山車站)") : (isDown ? "上行 (往大寮)" : "下行 (往哈瑪星)");

      const rideDuration = Math.abs(eObj.time - sObj.time);
      const stopCount = Math.abs(eObj.lineIdx - sObj.lineIdx);
      const depMin = findNextTrain(lineKey, startOffset, userMins, timetables);
      if (depMin === null) {
        alert("您選擇的時間已過今日末班車！");
        return;
      }

      document.getElementById("routeType").innerHTML = `直達車（${dirName}） <span style="font-size:13px;color:#888;">${dayLabel}</span>`;
      document.getElementById("trainDep").innerText = formatTime(depMin);
      document.getElementById("trainArr").innerText = formatTime(depMin + rideDuration);
      document.getElementById("duration").innerText = rideDuration + " 分鐘";
      document.getElementById("distance").innerText = exactDist.toFixed(2) + " 公里";
      document.getElementById("stopCount").innerText = stopCount + " 站";
      transferDetail.style.display = "none";
    } else {
      const isStartRed = sObj.line === "red";
      const mRedIdx = 16, mOrangeIdx = 3;
      const formosaObj = isStartRed ? allStations[mRedIdx] : allStations[25 + mOrangeIdx];

      const isSeg1Down = isStartRed ? (sObj.lineIdx < mRedIdx) : (sObj.lineIdx < mOrangeIdx);
      const seg1Key = isStartRed ? (isSeg1Down ? "red_down" : "red_up") : (isSeg1Down ? "orange_up" : "orange_down");
      const seg1StartOffset = isStartRed ? (isSeg1Down ? sObj.time : (50 - sObj.time)) : (isSeg1Down ? sObj.time : (24 - sObj.time));
      const seg1DirName = isStartRed ? (isSeg1Down ? "下行 (往小港)" : "上行 (往岡山車站)") : (isSeg1Down ? "上行 (往大寮)" : "下行 (往哈瑪星)");

      const seg1Stops = Math.abs((isStartRed ? mRedIdx : mOrangeIdx) - sObj.lineIdx);
      const seg1Ride = Math.abs((isStartRed ? KRTC_DATA.redLine[mRedIdx].time : KRTC_DATA.orangeLine[mOrangeIdx].time) - sObj.time);
      const seg1Dist = calculateExactDistance(sObj, formosaObj);

      const seg1DepMin = findNextTrain(seg1Key, seg1StartOffset, userMins, timetables);
      if (seg1DepMin === null) {
        alert("您選擇的時間已過第一段路線末班車！");
        return;
      }
      const seg1ArrMin = seg1DepMin + seg1Ride;
      const minTransferTime = seg1ArrMin + 3;

      const isSeg2Down = isStartRed ? (mOrangeIdx < eObj.lineIdx) : (mRedIdx < eObj.lineIdx);
      const formosaKey = !isStartRed ? (isSeg2Down ? "formosa_red_down" : "formosa_red_up") : (isSeg2Down ? "formosa_orange_up" : "formosa_orange_down");
      const seg2DirName = !isStartRed ? (isSeg2Down ? "下行 (往小港)" : "上行 (往岡山車站)") : (isSeg2Down ? "上行 (往大寮)" : "下行 (往哈瑪星)");

      const seg2Stops = Math.abs(eObj.lineIdx - (isStartRed ? mOrangeIdx : mRedIdx));
      const seg2Ride = Math.abs(eObj.time - (isStartRed ? KRTC_DATA.orangeLine[mOrangeIdx].time : KRTC_DATA.redLine[mRedIdx].time));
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

  async function initApp() {
    try {
      await loadTicketData();
      buildStationDropdowns();

      const fileInput = document.getElementById("manualTicketFile");
      if (fileInput) {
        fileInput.addEventListener("change", function(e) {
          const file = e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = function(evt) {
            try {
              const parsed = parseRelaxedJsonArray(evt.target.result);
              if (applyTicketRecords(parsed)) {
                buildStationDropdowns();
                if (document.getElementById("result").style.display === "block") calculateRoute();
              }
            } catch (err) {
              updateStatusBar(false, "❌ 檔案解析失敗：" + err.message, true);
            }
          };
          reader.readAsText(file, "UTF-8");
        });
      }

      const now = new Date();
      const depInput = document.getElementById("depTime");
      if (depInput) {
        depInput.value = String(now.getHours()).padStart(2, '0') + ":" + String(now.getMinutes()).padStart(2, '0');
      }

      const calcBtn = document.getElementById("calcBtn");
      if (calcBtn) calcBtn.addEventListener("click", calculateRoute);

      const radioButtons = document.querySelectorAll('input[name="dayType"]');
      const labels = document.querySelectorAll('.date-selector label');
      radioButtons.forEach((radio, idx) => {
        radio.addEventListener('change', function() {
          labels.forEach(l => l.classList.remove('active'));
          if (this.checked) labels[idx].classList.add('active');
          if (document.getElementById("result").style.display === "block") calculateRoute();
        });
      });
    } catch (fatalErr) {
      updateStatusBar(false, "❌ 初始化發生錯誤：" + fatalErr.message, true);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})();
