/* ==========================================================================
   PREMIER SCHOOLS EXHIBITION — interactions
   All sliders: autoplay + pause on hover/focus, swipe, keyboard, ARIA live
   region updates, and full respect for prefers-reduced-motion.
   ========================================================================== */
(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------------------
     Hero bunting decoration
     --------------------------------------------------------------------- */
  (function buildBunting() {
    var g = document.getElementById("buntingFlags");
    if (!g) return;
    var colors = ["#D9A441", "#E2543A", "#2F6F62"];
    var count = 30, w = 1200 / count;
    var html = "";
    for (var i = 0; i < count; i++) {
      var x = i * w;
      html += '<path d="M' + x + ' 0 L' + (x + w) + ' 0 L' + (x + w / 2) + ' 46 Z" fill="' + colors[i % 3] + '"/>';
    }
    g.innerHTML = html;
  })();

  /* ---------------------------------------------------------------------
     Mobile nav toggle
     --------------------------------------------------------------------- */
  var menuToggle = document.querySelector(".site-header__menu-toggle");
  var nav = document.getElementById("primary-nav");
  if (menuToggle && nav) {
    menuToggle.addEventListener("click", function () {
      var open = nav.getAttribute("data-open") === "true";
      nav.setAttribute("data-open", String(!open));
      menuToggle.setAttribute("aria-expanded", String(!open));
    });
  }

  /* ---------------------------------------------------------------------
     Swipe helper — returns {onStart, onEnd} given a callback(dx, dy)
     --------------------------------------------------------------------- */
  function addSwipe(el, callback) {
    var sx = 0, sy = 0, tracking = false;
    el.addEventListener("touchstart", function (e) {
      tracking = true;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    }, { passive: true });
    el.addEventListener("touchend", function (e) {
      if (!tracking) return;
      tracking = false;
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 40 || Math.abs(dy) > 40) callback(dx, dy);
    }, { passive: true });
  }

  /* =======================================================================
     HERO — dual-axis carousel (3 columns x 2 rows)
     ======================================================================= */
  (function heroCarousel() {
    var grid = document.getElementById("heroGrid");
    var viewport = document.getElementById("heroViewport");
    var section = document.querySelector(".hero");
    var dotsWrap = document.getElementById("heroDots");
    var announcer = document.getElementById("heroAnnouncer");
    var playPause = section.querySelector(".hero__play-pause");
    if (!grid) return;

    var COLS = 3, ROWS = 2;
    var col = 0, row = 0;
    var playing = !prefersReducedMotion;
    var timer = null;

    var titles = [
      ["80+ schools, one weekend", "Meet admissions teams", "Compare curricula side by side"],
      ["Real classrooms, real results", "Scholarship counselling", "Seats are limited"]
    ];

    // Build dots (one per slide, flat index)
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var dot = document.createElement("button");
        dot.className = "dot";
        dot.type = "button";
        dot.setAttribute("role", "tab");
        dot.setAttribute("aria-label", "Story " + (c + 1) + ", chapter " + (r + 1));
        dot.dataset.row = r;
        dot.dataset.col = c;
        dot.addEventListener("click", function () {
          goTo(parseInt(this.dataset.row, 10), parseInt(this.dataset.col, 10));
          restart();
        });
        dotsWrap.appendChild(dot);
      }
    }

    function render() {
      grid.style.transform = "translate(-" + (col * (100 / COLS)) + "%, -" + (row * (100 / ROWS)) + "%)";
      var dots = dotsWrap.querySelectorAll(".dot");
      dots.forEach(function (d) {
        var match = parseInt(d.dataset.row, 10) === row && parseInt(d.dataset.col, 10) === col;
        d.setAttribute("aria-selected", String(match));
      });
      if (announcer) {
        announcer.textContent = "Story " + (col + 1) + " of " + COLS + ", chapter " + (row + 1) +
          " of " + ROWS + ": " + titles[row][col];
      }
    }

    function goTo(r, c) {
      row = ((r % ROWS) + ROWS) % ROWS;
      col = ((c % COLS) + COLS) % COLS;
      render();
    }

    function tick() { goTo(row, col + 1); }

    function start() {
      if (prefersReducedMotion || !playing) return;
      stop();
      timer = window.setInterval(tick, 5500);
    }
    function stop() { if (timer) { window.clearInterval(timer); timer = null; } }
    function restart() { stop(); start(); }

    section.querySelectorAll('[data-action="col-prev"]').forEach(function (b) {
      b.addEventListener("click", function () { goTo(row, col - 1); restart(); });
    });
    section.querySelectorAll('[data-action="col-next"]').forEach(function (b) {
      b.addEventListener("click", function () { goTo(row, col + 1); restart(); });
    });
    section.querySelectorAll('[data-action="row-prev"]').forEach(function (b) {
      b.addEventListener("click", function () { goTo(row - 1, col); restart(); });
    });
    section.querySelectorAll('[data-action="row-next"]').forEach(function (b) {
      b.addEventListener("click", function () { goTo(row + 1, col); restart(); });
    });

    if (playPause) {
      playPause.addEventListener("click", function () {
        playing = !playing;
        playPause.setAttribute("aria-pressed", String(!playing));
        playPause.querySelector(".visually-hidden").textContent =
          playing ? "Pause automatic slideshow" : "Resume automatic slideshow";
        if (playing) start(); else stop();
      });
    }

    section.addEventListener("mouseenter", stop);
    section.addEventListener("mouseleave", function () { if (playing) start(); });
    section.addEventListener("focusin", stop);
    section.addEventListener("focusout", function () { if (playing) start(); });

    section.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { goTo(row, col - 1); restart(); }
      if (e.key === "ArrowRight") { goTo(row, col + 1); restart(); }
      if (e.key === "ArrowUp") { goTo(row - 1, col); restart(); }
      if (e.key === "ArrowDown") { goTo(row + 1, col); restart(); }
    });

    addSwipe(viewport, function (dx, dy) {
      if (Math.abs(dx) > Math.abs(dy)) {
        goTo(row, dx < 0 ? col + 1 : col - 1);
      } else {
        goTo(dy < 0 ? row + 1 : row - 1, col);
      }
      restart();
    });

    render();
    start();
  })();

  /* =======================================================================
     PARTICIPATING SCHOOL LOGOS — alternating marquee
     ======================================================================= */
  (function logosMarquee() {
    var rowA = document.getElementById("logosRowA");
    var rowB = document.getElementById("logosRowB");
    var list = document.getElementById("logosList");
    if (!rowA || !rowB) return;

    var schools = [
      "Oakridge International", "Riverdale Grammar", "Hillcrest Academy", "St. Mary's College",
      "Greenfield High", "Pinewood School", "Northgate Academy", "Lakeside College",
      "Maple Leaf School", "Sunrise International", "Crestwood Academy", "Westbridge College"
    ];

    function codeOf(name) {
      var words = name.replace(/[^A-Za-z ]/g, "").split(" ");
      return (words[0].slice(0, 1) + (words[1] ? words[1].slice(0, 2) : words[0].slice(1, 3))).toUpperCase();
    }

    function fillRow(row, names) {
      // duplicate the set once so the 50% looped translate is seamless
      names.concat(names).forEach(function (name) {
        var li = document.createElement("li");
        li.className = "logos__badge";
        li.title = name;
        li.innerHTML =
          '<svg viewBox="0 0 56 64" aria-hidden="true">' +
          '<path d="M28 4 L48 11 V31 C48 45 28 56 28 56 C28 56 8 45 8 31 V11 Z" fill="#FFFFFF" stroke="#14213D" stroke-width="2"/>' +
          '<text x="28" y="34" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="12" font-weight="500" fill="#14213D">' + codeOf(name) + '</text>' +
          '</svg>';
        row.appendChild(li);
      });
    }

    fillRow(rowA, schools);
    fillRow(rowB, schools.slice().reverse());

    schools.forEach(function (name) {
      var li = document.createElement("li");
      li.textContent = name;
      list.appendChild(li);
    });
  })();

  /* =======================================================================
     CHOOSE THE SCHOOL — desktop grid / mobile swipe slider
     ======================================================================= */
  (function schoolsSlider() {
    var viewport = document.getElementById("schoolsViewport");
    var grid = document.getElementById("schoolsGrid");
    var dotsWrap = document.getElementById("schoolsDots");
    if (!viewport || !grid) return;

    var cards = Array.prototype.slice.call(grid.children);
    cards.forEach(function (_, i) {
      var dot = document.createElement("button");
      dot.className = "dot";
      dot.type = "button";
      dot.setAttribute("role", "tab");
      dot.setAttribute("aria-label", "School card " + (i + 1));
      dot.addEventListener("click", function () {
        cards[i].scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", inline: "center", block: "nearest" });
      });
      dotsWrap.appendChild(dot);
    });

    function syncDots() {
      var dots = dotsWrap.querySelectorAll(".dot");
      var center = grid.scrollLeft + grid.clientWidth / 2;
      var closest = 0, min = Infinity;
      cards.forEach(function (card, i) {
        var dist = Math.abs((card.offsetLeft + card.offsetWidth / 2) - center);
        if (dist < min) { min = dist; closest = i; }
      });
      dots.forEach(function (d, i) { d.setAttribute("aria-selected", String(i === closest)); });
    }

    grid.addEventListener("scroll", function () {
      window.requestAnimationFrame(syncDots);
    }, { passive: true });

    syncDots();
  })();

  /* =======================================================================
     EXHIBITION HIGHLIGHTS — slider with prev/next, dots, autoplay
     ======================================================================= */
  (function exhibitionSlider() {
    var viewport = document.getElementById("exhibitionViewport");
    var track = document.getElementById("exhibitionTrack");
    var dotsWrap = document.getElementById("exhibitionDots");
    var section = document.querySelector(".exhibition");
    var playPause = section.querySelector(".exhibition__play-pause");
    if (!track) return;

    var cards = Array.prototype.slice.call(track.children);
    var index = 0;
    var playing = !prefersReducedMotion;
    var timer = null;

    function visibleCount() {
      var w = window.innerWidth;
      if (w <= 640) return 1;
      if (w <= 980) return 2;
      return 3;
    }

    function maxIndex() { return Math.max(0, cards.length - visibleCount()); }

    cards.forEach(function (_, i) {
      var dot = document.createElement("button");
      dot.className = "dot";
      dot.type = "button";
      dot.setAttribute("role", "tab");
      dot.setAttribute("aria-label", "Highlight " + (i + 1));
      dot.addEventListener("click", function () { goTo(i); restart(); });
      dotsWrap.appendChild(dot);
    });

    function render() {
      var cardWidth = cards[0].getBoundingClientRect().width;
      var gap = parseFloat(getComputedStyle(track).gap || 24);
      track.style.transform = "translateX(-" + (index * (cardWidth + gap)) + "px)";
      var dots = dotsWrap.querySelectorAll(".dot");
      dots.forEach(function (d, i) { d.setAttribute("aria-selected", String(i === index)); });
    }

    function goTo(i) {
      index = Math.max(0, Math.min(i, maxIndex()));
      render();
    }

    function tick() { goTo(index >= maxIndex() ? 0 : index + 1); }

    function start() {
      if (prefersReducedMotion || !playing) return;
      stop();
      timer = window.setInterval(tick, 4500);
    }
    function stop() { if (timer) { window.clearInterval(timer); timer = null; } }
    function restart() { stop(); start(); }

    section.querySelector('[data-action="prev"]').addEventListener("click", function () { goTo(index - 1); restart(); });
    section.querySelector('[data-action="next"]').addEventListener("click", function () { goTo(index + 1); restart(); });

    if (playPause) {
      playPause.addEventListener("click", function () {
        playing = !playing;
        playPause.setAttribute("aria-pressed", String(!playing));
        playPause.querySelector(".visually-hidden").textContent =
          playing ? "Pause automatic slideshow" : "Resume automatic slideshow";
        if (playing) start(); else stop();
      });
    }

    section.addEventListener("mouseenter", stop);
    section.addEventListener("mouseleave", function () { if (playing) start(); });
    section.addEventListener("focusin", stop);
    section.addEventListener("focusout", function () { if (playing) start(); });

    addSwipe(viewport, function (dx) { goTo(dx < 0 ? index + 1 : index - 1); restart(); });

    window.addEventListener("resize", function () { goTo(index); });

    render();
    start();
  })();

})();
