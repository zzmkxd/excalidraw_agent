/**
 * Quiet Spec v2 · catalog + sticky rail + prev/next
 * Each page sets: <body data-qs-page="slug" data-qs-root=".."|>
 * data-qs-root = relative path from this file to v2/ ("" on index, ".." under diagrams/)
 */
(function () {
  var CATALOG = [
    {
      id: "index",
      file: "index.html",
      label: "目录",
      title: "Quiet Spec",
      blurb: "原理 · 色板 · 图目录",
    },
    {
      id: "architecture-diagram",
      file: "diagrams/architecture-diagram.html",
      label: "架构",
      title: "分层架构",
      blurb: "分区发丝化 · 正交肘线 · Teal 主角",
    },
    {
      id: "flowchart",
      file: "diagrams/flowchart.html",
      label: "流程",
      title: "审批流程",
      blurb: "起止胶囊 · 浅砂判定 · 否支路降权",
    },
    {
      id: "sequence-diagram",
      file: "diagrams/sequence-diagram.html",
      label: "时序",
      title: "下单时序",
      blurb: "生命线发丝 · 返回虚线降权",
    },
    {
      id: "mind-map",
      file: "diagrams/mind-map.html",
      label: "导图",
      title: "产品导图",
      blurb: "多色例外 · 仍低饱和细线",
    },
    {
      id: "er-diagram",
      file: "diagrams/er-diagram.html",
      label: "ER",
      title: "订单域 ER",
      blurb: "左齐字段 · Teal 联结实体",
    },
    {
      id: "org-chart",
      file: "diagrams/org-chart.html",
      label: "组织",
      title: "工程组织",
      blurb: "尺寸/线宽分层 · 无色编码",
    },
    {
      id: "data-flow-diagram",
      file: "diagrams/data-flow-diagram.html",
      label: "数据流",
      title: "入库数据流",
      blurb: "椭圆处理 · 形状先于颜色",
    },
  ];

  function rootPrefix() {
    var raw = document.body.getAttribute("data-qs-root");
    if (raw === null || raw === "") return "";
    return raw.replace(/\/?$/, "/");
  }

  function hrefFor(entry) {
    return rootPrefix() + entry.file;
  }

  function currentId() {
    return document.body.getAttribute("data-qs-page") || "index";
  }

  function indexOf(id) {
    for (var i = 0; i < CATALOG.length; i++) {
      if (CATALOG[i].id === id) return i;
    }
    return 0;
  }

  function mountRail() {
    var host = document.querySelector("[data-qs-rail]");
    if (!host) return;
    var cur = currentId();
    var wrap = document.createElement("div");
    wrap.className = "wrap";
    CATALOG.forEach(function (entry) {
      var a = document.createElement("a");
      a.href = hrefFor(entry);
      a.textContent = entry.label;
      if (entry.id === cur) a.className = "is-active";
      wrap.appendChild(a);
    });
    host.innerHTML = "";
    host.appendChild(wrap);
  }

  function mountCatalog() {
    var host = document.querySelector("[data-qs-catalog]");
    if (!host) return;
    host.innerHTML = "";
    CATALOG.filter(function (e) {
      return e.id !== "index";
    }).forEach(function (entry) {
      var a = document.createElement("a");
      a.className = "card";
      a.href = hrefFor(entry);
      a.innerHTML =
        '<p class="slug">' +
        entry.id +
        "</p><h3>" +
        entry.title +
        "</h3><p>" +
        entry.blurb +
        '</p><span class="file">' +
        entry.file +
        "</span>";
      host.appendChild(a);
    });
  }

  function mountPager() {
    var host = document.querySelector("[data-qs-pager]");
    if (!host) return;
    var i = indexOf(currentId());
    var prev = i > 0 ? CATALOG[i - 1] : null;
    var next = i < CATALOG.length - 1 ? CATALOG[i + 1] : null;
    host.innerHTML = "";
    if (prev) {
      var aPrev = document.createElement("a");
      aPrev.href = hrefFor(prev);
      aPrev.innerHTML =
        '<span class="dir">上一页</span>' + prev.title + " · " + prev.label;
      host.appendChild(aPrev);
    } else {
      host.appendChild(document.createElement("span"));
    }
    if (next) {
      var aNext = document.createElement("a");
      aNext.className = "next";
      aNext.href = hrefFor(next);
      aNext.innerHTML =
        '<span class="dir">下一页</span>' + next.title + " · " + next.label;
      host.appendChild(aNext);
    }
  }

  window.QuietSpecNav = {
    catalog: CATALOG,
    hrefFor: hrefFor,
  };

  document.addEventListener("DOMContentLoaded", function () {
    mountRail();
    mountCatalog();
    mountPager();
  });
})();
