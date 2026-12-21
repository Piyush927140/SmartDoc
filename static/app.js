(function () {
    "use strict";

    // Theme toggle
    var themeToggle = document.getElementById("themeToggle");
    if (themeToggle) {
        themeToggle.addEventListener("click", function () {
            var current = document.documentElement.getAttribute("data-theme") || "light";
            var next = current === "dark" ? "light" : "dark";
            document.documentElement.setAttribute("data-theme", next);
            try {
                localStorage.setItem("smartdoc-theme", next);
            } catch (e) {}
        });
    }

    // Friendly local date formatting for SQLite UTC timestamps
    var dateEls = document.querySelectorAll("time.js-date[datetime]");
    if (dateEls.length > 0 && window.Intl && Intl.DateTimeFormat) {
        var now = new Date();
        var todayKey = now.toDateString();
        var yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);
        var yesterdayKey = yesterday.toDateString();

        var timeFmt = new Intl.DateTimeFormat(undefined, {
            hour: "numeric",
            minute: "2-digit"
        });
        var dateFmt = new Intl.DateTimeFormat(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric"
        });

        dateEls.forEach(function (el) {
            var raw = el.getAttribute("datetime");
            if (!raw) return;
            var iso = raw.indexOf("T") === -1 ? raw.replace(" ", "T") + "Z" : raw;
            var parsed = new Date(iso);
            if (isNaN(parsed.getTime())) return;

            var key = parsed.toDateString();
            if (key === todayKey) {
                el.textContent = "Today, " + timeFmt.format(parsed);
            } else if (key === yesterdayKey) {
                el.textContent = "Yesterday";
            } else {
                el.textContent = dateFmt.format(parsed);
            }
            el.setAttribute("title", parsed.toLocaleString());
        });
    }

    // Upload dropzone, preview & image thumbnail
    var dropzone = document.getElementById("dropzone");
    var fileInput = document.getElementById("fileInput");
    var filePreview = document.getElementById("filePreview");
    var previewName = document.getElementById("previewName");
    var previewSize = document.getElementById("previewSize");
    var previewBadge = document.getElementById("previewBadge");
    var previewThumb = document.getElementById("previewThumb");
    var clearFileBtn = document.getElementById("clearFileBtn");
    var uploadForm = document.getElementById("uploadForm");
    var submitBtn = document.getElementById("submitBtn");
    var activeObjectUrl = null;

    function revokeThumb() {
        if (activeObjectUrl) {
            URL.revokeObjectURL(activeObjectUrl);
            activeObjectUrl = null;
        }
    }

    function formatBytes(bytes) {
        if (!bytes) return "0 B";
        var units = ["B", "KB", "MB", "GB"];
        var i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
        return (bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1) + " " + units[i];
    }

    function updatePreview(file) {
        if (!filePreview) return;
        revokeThumb();

        if (!file) {
            filePreview.hidden = true;
            if (previewThumb) {
                previewThumb.removeAttribute("src");
                previewThumb.hidden = true;
            }
            if (previewBadge) previewBadge.hidden = false;
            return;
        }

        var ext = (file.name.split(".").pop() || "FILE").toUpperCase();
        previewName.textContent = file.name;
        previewSize.textContent = formatBytes(file.size);

        var isImage = file.type && file.type.indexOf("image/") === 0;
        if (isImage && previewThumb && window.URL && URL.createObjectURL) {
            activeObjectUrl = URL.createObjectURL(file);
            previewThumb.src = activeObjectUrl;
            previewThumb.hidden = false;
            if (previewBadge) previewBadge.hidden = true;
        } else {
            if (previewThumb) {
                previewThumb.removeAttribute("src");
                previewThumb.hidden = true;
            }
            if (previewBadge) {
                previewBadge.textContent = ext;
                previewBadge.className = "file-tag " + (ext === "PDF" ? "is-pdf" : "is-img");
                previewBadge.hidden = false;
            }
        }

        filePreview.hidden = false;
    }

    if (dropzone && fileInput) {
        dropzone.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInput.click();
            }
        });

        fileInput.addEventListener("change", function () {
            updatePreview(fileInput.files && fileInput.files[0]);
        });

        ["dragenter", "dragover"].forEach(function (evtName) {
            dropzone.addEventListener(evtName, function (e) {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.add("is-dragover");
            });
        });

        ["dragleave", "drop"].forEach(function (evtName) {
            dropzone.addEventListener(evtName, function (e) {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.remove("is-dragover");
            });
        });

        dropzone.addEventListener("drop", function (e) {
            var dt = e.dataTransfer;
            if (dt && dt.files && dt.files.length > 0) {
                try {
                    fileInput.files = dt.files;
                } catch (err) {}
                updatePreview(dt.files[0]);
            }
        });
    }

    if (clearFileBtn && fileInput) {
        clearFileBtn.addEventListener("click", function () {
            fileInput.value = "";
            updatePreview(null);
        });
    }

    if (uploadForm && submitBtn) {
        uploadForm.addEventListener("submit", function () {
            if (fileInput && fileInput.files && fileInput.files.length > 0) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Reading document\u2026</span>';
            }
        });
    }

    // Result page: copy extracted text
    var copyBtn = document.getElementById("copyTextBtn");
    var extractedTextEl = document.getElementById("extractedText");
    var originalText = extractedTextEl ? (extractedTextEl.textContent || "") : "";

    if (copyBtn && extractedTextEl) {
        var defaultCopyHTML = copyBtn.innerHTML;
        copyBtn.addEventListener("click", function () {
            function showCopied() {
                copyBtn.classList.add("btn-copied");
                copyBtn.innerHTML =
                    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
                    "<span>Copied</span>";
                setTimeout(function () {
                    copyBtn.classList.remove("btn-copied");
                    copyBtn.innerHTML = defaultCopyHTML;
                }, 1700);
            }

            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(originalText).then(showCopied).catch(function () {
                    fallbackCopy(originalText, showCopied);
                });
            } else {
                fallbackCopy(originalText, showCopied);
            }
        });
    }

    function fallbackCopy(text, onSuccess) {
        var textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand("copy");
            onSuccess();
        } catch (e) {}
        document.body.removeChild(textarea);
    }

    // Result page: reading font toggle (Mono / Serif)
    var fontButtons = document.querySelectorAll(".seg-btn[data-font]");
    if (extractedTextEl && fontButtons.length > 0) {
        function applyFont(mode) {
            var font = mode === "serif" ? "serif" : "mono";
            extractedTextEl.classList.toggle("font-serif", font === "serif");
            extractedTextEl.classList.toggle("font-mono", font === "mono");
            fontButtons.forEach(function (btn) {
                btn.classList.toggle("is-active", btn.getAttribute("data-font") === font);
            });
        }

        try {
            var savedFont = localStorage.getItem("smartdoc-reader-font");
            if (savedFont === "serif" || savedFont === "mono") {
                applyFont(savedFont);
            }
        } catch (e) {}

        fontButtons.forEach(function (btn) {
            btn.addEventListener("click", function () {
                var chosen = btn.getAttribute("data-font");
                applyFont(chosen);
                try {
                    localStorage.setItem("smartdoc-reader-font", chosen);
                } catch (e) {}
            });
        });
    }

    // Result page: safe find-in-text highlighter
    var findInput = document.getElementById("findInText");
    var findCount = document.getElementById("findCount");
    if (findInput && extractedTextEl) {
        findInput.addEventListener("input", function () {
            var query = findInput.value;
            extractedTextEl.textContent = "";

            if (!query) {
                extractedTextEl.textContent = originalText;
                if (findCount) findCount.textContent = "";
                return;
            }

            var lowerText = originalText.toLowerCase();
            var lowerQuery = query.toLowerCase();
            var fragment = document.createDocumentFragment();
            var start = 0;
            var matches = 0;
            var idx;

            while ((idx = lowerText.indexOf(lowerQuery, start)) !== -1) {
                if (idx > start) {
                    fragment.appendChild(document.createTextNode(originalText.slice(start, idx)));
                }
                var mark = document.createElement("mark");
                mark.className = "match-hl";
                mark.textContent = originalText.slice(idx, idx + query.length);
                fragment.appendChild(mark);
                matches += 1;
                start = idx + query.length;
            }

            if (start < originalText.length) {
                fragment.appendChild(document.createTextNode(originalText.slice(start)));
            }

            extractedTextEl.appendChild(fragment);
            if (findCount) {
                findCount.textContent = matches === 0
                    ? "No matches"
                    : matches + (matches === 1 ? " match" : " matches");
            }
        });
    }

    // History page: live filename filter
    var historySearch = document.getElementById("historySearch");
    var historyRows = document.querySelectorAll("tbody tr[data-filename]");
    var noMatchesRow = document.getElementById("noMatchesRow");
    var visibleCount = document.getElementById("visibleCount");
    var visibleLabel = document.getElementById("visibleLabel");

    if (historySearch && historyRows.length > 0) {
        historySearch.addEventListener("input", function () {
            var query = historySearch.value.trim().toLowerCase();
            var shown = 0;
            historyRows.forEach(function (row) {
                var name = (row.getAttribute("data-filename") || "").toLowerCase();
                var match = !query || name.indexOf(query) !== -1;
                row.hidden = !match;
                if (match) shown += 1;
            });
            if (visibleCount) visibleCount.textContent = String(shown);
            if (visibleLabel) visibleLabel.textContent = shown === 1 ? "document" : "documents";
            if (noMatchesRow) noMatchesRow.hidden = shown !== 0;
        });
    }
})();
