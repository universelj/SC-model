/*
 * 下游·封装测试小区 —— 界面与导航（上一站/下一站、站点列表、说明面板、自动漫游、#网址）
 */
(function () {
  "use strict";
  var S = window.PACKAGING_STATIONS || [];
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var ZONE = { line: "封测生产线", advanced: "先进封装车间" };

  var cur = -1;        // 当前工位下标，-1 = 全景
  var api = null;
  var timer = null;

  function panelHTML(st) {
    return '<div class="hd"><div class="no">' + st.no + '</div><div><div class="zone">' + esc(ZONE[st.zone] || "") + '</div><h2>' + esc(st.name) + '</h2><p class="sub">' + esc(st.sub) + '</p></div><button class="x" id="closeP" aria-label="收起说明">×</button></div>' +
      '<div class="bd"><p class="lead">' + esc(st.oneLine) + '</p>' +
      '<div class="box"><b>打个比方</b>' + esc(st.analogy) + '</div>' +
      '<ul>' + st.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join("") + '</ul>' +
      '<div class="money"><b>投资看点</b>' + esc(st.money) + '</div>' +
      '<dl class="kv"><dt>设备材料</dt><dd>' + esc(st.gear) + '</dd><dt>代表公司</dt><dd>' + esc(st.players) + '</dd></dl></div>';
  }
  function introHTML() {
    return '<div class="hd"><div class="no">封</div><div><div class="zone">下游 · 封装测试小区</div><h2>芯片出厂前的最后一站</h2><p class="sub">晶圆厂做出的是一整片“大饼”，这里把它切开、包好、体检、出货</p></div><button class="x" id="closeP" aria-label="收起说明">×</button></div>' +
      '<div class="bd"><p class="lead">沿着厂房里的传送带，从左到右走 8 个工位；后面的玻璃房是先进封装车间，展示 AI 芯片怎么“拼装”。</p>' +
      '<div class="box"><b>打个比方</b>封装像给一块极薄极脆的饼干装进防摔盒、接上插头；测试像出厂前的体检。</div>' +
      '<ul><li>点“下一站”或直接点设备，看每个工位在干什么。</li><li>点“跟着芯片走”，镜头会自动一站站带你看完。</li><li>传送带上的小托盘，就是一片晶圆变成芯片的全过程。</li></ul>' +
      '<div class="money"><b>投资看点</b>传统封测是“来料加工、赚加工费”的重资产生意；AI 芯片让先进封装变成稀缺产能，价值被重新评估。</div></div>';
  }

  function bindClose() { var b = $("closeP"); if (b) b.onclick = function () { $("panel").classList.add("hide"); }; }

  function show(i, fromHash) {
    cur = i;
    var p = $("panel");
    if (i < 0) {
      p.innerHTML = introHTML();
      $("step").textContent = "共 " + S.length + " 站";
      $("nm").textContent = "全景 · 封测小区";
      if (api) api.overview();
      if (!fromHash) setHash("");
    } else {
      var st = S[i];
      p.innerHTML = panelHTML(st);
      $("step").textContent = "第 " + st.no + " 站 / 共 " + S.length + " 站";
      $("nm").textContent = st.name;
      if (api) api.focus(st.id);
      if (!fromHash) setHash(st.id);
    }
    p.classList.remove("hide");
    p.querySelector(".bd").scrollTop = 0;
    bindClose();
    $("prev").disabled = i <= -1;
    $("next").disabled = i >= S.length - 1;
    renderList();
  }

  function setHash(id) {
    try { history.replaceState(null, "", id ? "#" + id : location.pathname + location.search); } catch (e) { /* 部分内嵌环境不允许改网址 */ }
  }

  function renderList() {
    var html = "";
    ["line", "advanced"].forEach(function (z) {
      html += "<h3>" + ZONE[z] + "</h3>";
      S.forEach(function (st, i) {
        if (st.zone !== z) return;
        html += '<button data-i="' + i + '" class="' + (i === cur ? "cur" : "") + '"><span class="n">' + st.no + "</span><span>" + esc(st.name) + "</span></button>";
      });
    });
    $("list").innerHTML = html;
    Array.prototype.forEach.call($("list").querySelectorAll("button"), function (b) {
      b.onclick = function () { stop(); toggleList(false); show(+b.dataset.i); };
    });
  }
  function toggleList(open) {
    var l = $("list");
    var o = open == null ? !l.classList.contains("open") : open;
    l.classList.toggle("open", o);
    $("btnList").setAttribute("aria-expanded", o ? "true" : "false");
    $("btnList").classList.toggle("on", o);
  }

  // 自动漫游
  function play() {
    if (timer) return stop();
    $("play").classList.add("on");
    $("play").innerHTML = '■ <span class="long">停止漫游</span>';
    if (cur >= S.length - 1) show(-1);
    step();
    timer = setInterval(step, 9000);
  }
  function step() {
    if (cur >= S.length - 1) { stop(); return; }
    show(cur + 1);
  }
  function stop() {
    if (!timer) return;
    clearInterval(timer); timer = null;
    $("play").classList.remove("on");
    $("play").innerHTML = '▶ <span class="long">跟着芯片走</span>';
  }

  function fromHash() {
    var id = (location.hash || "").replace("#", "");
    var i = -1;
    S.forEach(function (st, k) { if (st.id === id) i = k; });
    show(i, true);
  }

  // 事件
  $("prev").onclick = function () { stop(); show(Math.max(-1, cur - 1)); };
  $("next").onclick = function () { stop(); show(Math.min(S.length - 1, cur + 1)); };
  $("play").onclick = play;
  $("btnOver").onclick = function () { stop(); toggleList(false); show(-1); };
  $("btnList").onclick = function () { toggleList(); };
  window.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { stop(); show(Math.min(S.length - 1, cur + 1)); }
    else if (e.key === "ArrowLeft") { stop(); show(Math.max(-1, cur - 1)); }
    else if (e.key === "Escape") { toggleList(false); }
  });
  window.addEventListener("hashchange", fromHash);
  setTimeout(function () { var h = $("hint"); if (h) h.style.opacity = "0"; }, 9000);

  // 启动 3D
  function fail() {
    $("load").classList.add("done");
    $("stage").style.display = "none";
    ["nav", "panel", "list", "hint"].forEach(function (id) { $(id).style.display = "none"; });
    document.body.style.overflow = "auto";
    $("err").style.display = "block";
    $("errList").innerHTML = S.map(function (st) { return "<h3>" + st.no + ". " + esc(st.name) + "</h3><p>" + esc(st.oneLine) + "</p><p>" + esc(st.analogy) + "</p>"; }).join("");
  }
  try {
    if (!window.THREE || !window.THREE.OrbitControls || !window.PackagingScene) throw new Error("three missing");
    api = window.PackagingScene.create($("stage"), S);
    api.onPick = function (id) { stop(); toggleList(false); S.forEach(function (st, k) { if (st.id === id) show(k); }); };
    api.onUserMove = function () { stop(); };
    requestAnimationFrame(function () { $("load").classList.add("done"); });
  } catch (e) {
    console.error(e);
    fail();
    return;
  }
  fromHash();
})();
