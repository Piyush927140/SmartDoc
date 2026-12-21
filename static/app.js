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

    // Upload dropzone & file preview
    var dropzone = document.getElementById("dropzone");
    var fileInput = document.getElementById("fileInput");
    var filePreview = document.getElementById("filePreview");
    var previewName = document.getElementById("previewName");
    var previewSize = document.getElementById("previewSize");
    var previewBadge = document.getElementById("previewBadge");
    var clearFileBtn = document.getElementById("clearFileBtn");
    var uploadForm = document.getElementById("uploadForm");
    var submitBtn = document.getElementById("submitBtn");

    function formatBytes(bytes) {
        if (!bytes) return "0 B";
        var units = ["B", "KB", "MB", "GB"];
        var i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
        return (bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 2) + " " + units[i];
    }

    function updatePreview(file) {
        if (!filePreview) return;
        if (!file) {
            filePreview.hidden = true;
            return;
        }
        var ext = (file.name.split(".").pop() || "FILE").toUpperCase();
        previewName.textContent = file.name;
        previewSize.textContent = formatBytes(file.size);
        previewBadge.textContent = ext;
        previewBadge.className = "badge " + (ext === "PDF" ? "badge-pdf" : "badge-img");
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
                dropzone.classList.add("dragover");
            });
        });

        ["dragleave", "drop"].forEach(function (evtName) {
            dropzone.addEventListener(evtName, function (e) {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.remove("dragover");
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
                submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Extracting text\u2026</span>';
            }
        });
    }

    // Result page: copy extracted text
    var copyBtn = document.getElementById("copyTextBtn");
    var extractedTextEl = document.getElementById("extractedText");
    if (copyBtn && extractedTextEl) {
        var defaultCopyHTML = copyBtn.innerHTML;
        copyBtn.addEventListener("click", function () {
            var text = extractedTextEl.textContent || "";
            function showCopied() {
                copyBtn.classList.add("btn-copied");
                copyBtn.innerHTML =
                    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
                    "<span>Copied!</span>";
                setTimeout(function () {
                    copyBtn.classList.remove("btn-copied");
                    copyBtn.innerHTML = defaultCopyHTML;
                }, 1800);
            }

            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(showCopied).catch(function () {
                    fallbackCopy(text, showCopied);
                });
            } else {
                fallbackCopy(text, showCopied);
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

    // History page: live filename filter
    var historySearch = document.getElementById("historySearch");
    var historyRows = document.querySelectorAll("tbody tr[data-filename]");
    var noMatchesRow = document.getElementById("noMatchesRow");
    var visibleCount = document.getElementById("visibleCount");

    if (historySearch && historyRows.length > 0) {
        historySearch.addEventListener("input", function () {
            var query = historySearch.value.trim().toLowerCase();
            var shown = 0;
            historyRows.forEach(function (row) {
                var name = (row.getAttribute("data-filename") || "").toLowerCase();
                var match = !query || name.indexOf(query) !== -1;
                row.style.display = match ? "" : "none";
                if (match) shown += 1;
            });
            if (visibleCount) {
                visibleCount.textContent = String(shown);
            }
            if (noMatchesRow) {
                noMatchesRow.style.display = shown === 0 ? "" : "none";
            }
        });
    }
})();
