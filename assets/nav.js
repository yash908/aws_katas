/* Shared nav + quiz helper. No external requests. */
(function () {
  var PAGES = [
    { href: "index.html", label: "Start" },
    { href: "foundations.html", label: "Foundations" },
    { href: "routing.html", label: "Routing" },
    { href: "dns.html", label: "Route 53" },
    { href: "containers.html", label: "ECS & ECR" },
    { href: "terraform.html", label: "Terraform" },
    { href: "simulator.html", label: "Simulator" },
    { href: "recap.html", label: "Recap" }
  ];

  function currentPage() {
    var p = window.location.pathname.split("/").pop();
    return p && p.length ? p : "index.html";
  }

  function buildNav() {
    var host = document.getElementById("site-nav");
    if (!host) return;
    var here = currentPage();
    var html = '<a class="brand" href="index.html">AWS <span>Field Guide</span></a>';
    for (var i = 0; i < PAGES.length; i++) {
      var p = PAGES[i];
      var cls = p.href === here ? "link active" : "link";
      html += '<a class="' + cls + '" href="' + p.href + '">' + p.label + "</a>";
    }
    host.innerHTML = html;
  }

  /* Quiz: expects .quiz[data-answer="1"] with button.opts > button children. */
  function wireQuizzes() {
    var quizzes = document.querySelectorAll(".quiz");
    for (var i = 0; i < quizzes.length; i++) {
      (function (quiz) {
        var answer = parseInt(quiz.getAttribute("data-answer"), 10);
        var buttons = quiz.querySelectorAll(".opts button");
        var explain = quiz.querySelector(".explain");
        for (var b = 0; b < buttons.length; b++) {
          buttons[b].addEventListener("click", function () {
            if (quiz.getAttribute("data-done") === "1") return;
            quiz.setAttribute("data-done", "1");
            for (var k = 0; k < buttons.length; k++) {
              buttons[k].disabled = true;
              if (k === answer) buttons[k].classList.add("correct");
            }
            if (parseInt(this.getAttribute("data-index"), 10) !== answer) {
              this.classList.add("wrong");
            }
            if (explain) explain.classList.add("show");
          });
          buttons[b].setAttribute("data-index", String(b));
        }
      })(quizzes[i]);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    buildNav();
    wireQuizzes();
  });
})();
