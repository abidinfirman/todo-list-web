(function () {
  'use strict';

  var STORAGE_KEY = 'todo-app.items';
  var PREFS_KEY = 'todo-app.prefs';

  var $ = function (id) { return document.getElementById(id); };

  var els = {
    form: $('todoForm'),
    input: $('todoInput'),
    due: $('todoDue'),
    category: $('todoCategory'),
    categoryList: $('categoryList'),
    prioGroup: $('prioGroup'),
    list: $('todoList'),
    empty: $('emptyState'),
    emptyTitle: $('emptyTitle'),
    emptySub: $('emptySub'),
    counter: $('counter'),
    search: $('searchInput'),
    sort: $('sortSelect'),
    filterGroup: $('filterGroup'),
    clearDone: $('clearDone'),
    toggleAll: $('toggleAll'),
    themeToggle: $('themeToggle'),
    dataBtn: $('dataBtn'),
    dataModal: $('dataModal'),
    doExport: $('doExport'),
    dropzone: $('dropzone'),
    importFile: $('importFile'),
    exportCount: $('exportCount'),
    exportName: $('exportName'),
    today: $('today'),
    ringFill: $('ringFill'),
    ringLabel: $('ringLabel'),
    progressTitle: $('progressTitle'),
    progressSub: $('progressSub'),
    statActive: $('statActive'),
    statToday: $('statToday'),
    statOverdue: $('statOverdue'),
    catBar: $('categoryFilterBar'),
    catName: $('categoryFilterName'),
    catClear: $('clearCategoryFilter'),
    toast: $('toast'),
    toastIcon: $('toastIcon'),
    toastText: $('toastText'),
    toastUndo: $('toastUndo')
  };

  var PRIORITY_RANK = { high: 0, normal: 1, low: 2 };
  var PRIORITY_LABEL = { high: 'Tinggi', normal: 'Normal', low: 'Rendah' };

  var todos = loadTodos();
  var prefs = loadPrefs();
  var draftPriority = 'normal';
  var categoryFilter = '';
  var query = '';

  /* ==========================================================
     Penyimpanan
     ========================================================== */
  function loadTodos() {
    var raw;
    try { raw = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch (e) { raw = null; }
    if (!Array.isArray(raw)) return [];
    return raw.map(normalize).filter(Boolean);
  }

  function normalize(t) {
    if (!t || typeof t.text !== 'string') return null;
    return {
      id: t.id ? String(t.id) : makeId(),
      text: t.text.slice(0, 200),
      priority: PRIORITY_RANK.hasOwnProperty(t.priority) ? t.priority : 'normal',
      due: typeof t.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.due) ? t.due : '',
      category: typeof t.category === 'string' ? t.category.slice(0, 24) : '',
      done: !!t.done,
      createdAt: typeof t.createdAt === 'number' ? t.createdAt : Date.now(),
      completedAt: typeof t.completedAt === 'number' ? t.completedAt : null
    };
  }

  function saveTodos() { localStorage.setItem(STORAGE_KEY, JSON.stringify(todos)); }

  function loadPrefs() {
    var raw;
    try { raw = JSON.parse(localStorage.getItem(PREFS_KEY)); } catch (e) { raw = null; }
    raw = raw || {};
    return {
      theme: raw.theme === 'dark' || raw.theme === 'light' ? raw.theme : null,
      filter: raw.filter || 'all',
      sort: raw.sort || 'manual'
    };
  }

  function savePrefs() { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); }

  function makeId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  /* ==========================================================
     Tanggal
     ========================================================== */
  function toKey(date) {
    var m = String(date.getMonth() + 1).padStart(2, '0');
    var d = String(date.getDate()).padStart(2, '0');
    return date.getFullYear() + '-' + m + '-' + d;
  }

  function todayKey() { return toKey(new Date()); }

  function daysUntil(key) {
    var parts = key.split('-');
    var target = new Date(+parts[0], +parts[1] - 1, +parts[2]);
    var now = new Date();
    now.setHours(0, 0, 0, 0);
    return Math.round((target - now) / 86400000);
  }

  function describeDue(key) {
    var diff = daysUntil(key);
    if (diff === 0) return { text: 'Hari ini', tone: 'soon' };
    if (diff === 1) return { text: 'Besok', tone: 'soon' };
    if (diff === -1) return { text: 'Kemarin', tone: 'late' };
    if (diff < -1) return { text: 'Telat ' + Math.abs(diff) + ' hari', tone: 'late' };
    if (diff <= 7) return { text: diff + ' hari lagi', tone: 'soon' };
    var parts = key.split('-');
    var d = new Date(+parts[0], +parts[1] - 1, +parts[2]);
    return {
      text: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
      tone: 'normal'
    };
  }

  function isOverdue(t) { return !t.done && t.due && daysUntil(t.due) < 0; }
  function isDueToday(t) { return !t.done && t.due === todayKey(); }

  /* ==========================================================
     Operasi data
     ========================================================== */
  function findIndex(id) {
    for (var i = 0; i < todos.length; i++) if (todos[i].id === id) return i;
    return -1;
  }

  function addTodo(data) {
    todos.unshift(normalize({
      id: makeId(),
      text: data.text,
      priority: data.priority,
      due: data.due,
      category: data.category,
      done: false,
      createdAt: Date.now()
    }));
    saveTodos();
    render();
  }

  function updateTodo(id, patch) {
    var i = findIndex(id);
    if (i === -1) return;
    for (var k in patch) if (patch.hasOwnProperty(k)) todos[i][k] = patch[k];
    saveTodos();
    render();
  }

  function toggleTodo(id) {
    var i = findIndex(id);
    if (i === -1) return;
    todos[i].done = !todos[i].done;
    todos[i].completedAt = todos[i].done ? Date.now() : null;
    saveTodos();
    render();
  }

  function removeTodo(id) {
    var i = findIndex(id);
    if (i === -1) return;
    var snapshot = todos.slice();
    var removed = todos[i];
    todos.splice(i, 1);
    saveTodos();
    render();
    showToast('"' + truncate(removed.text, 28) + '" dihapus', snapshot);
  }

  function truncate(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  /* ==========================================================
     Filter, urut, tampil
     ========================================================== */
  function matchesFilter(t) {
    switch (prefs.filter) {
      case 'active': return !t.done;
      case 'done': return t.done;
      case 'today': return isDueToday(t);
      case 'overdue': return isOverdue(t);
      default: return true;
    }
  }

  function visibleTodos() {
    var q = query.toLowerCase();
    var out = todos.filter(function (t) {
      if (!matchesFilter(t)) return false;
      if (categoryFilter && t.category.toLowerCase() !== categoryFilter.toLowerCase()) return false;
      if (q && t.text.toLowerCase().indexOf(q) === -1 && t.category.toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    if (prefs.sort === 'manual') return out;

    return out.slice().sort(function (a, b) {
      switch (prefs.sort) {
        case 'due':
          if (!a.due && !b.due) return 0;
          if (!a.due) return 1;
          if (!b.due) return -1;
          return a.due < b.due ? -1 : a.due > b.due ? 1 : 0;
        case 'priority':
          return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || b.createdAt - a.createdAt;
        case 'created':
          return b.createdAt - a.createdAt;
        case 'alpha':
          return a.text.localeCompare(b.text, 'id', { sensitivity: 'base' });
        default:
          return 0;
      }
    });
  }

  function buildItem(todo) {
    var li = document.createElement('li');
    li.className = 'item' + (todo.done ? ' is-done' : '');
    li.dataset.id = todo.id;
    li.dataset.priority = todo.priority;

    // pegangan seret — li baru bisa diseret saat pegangan ditekan,
    // supaya teks di dalamnya tetap bisa diseleksi & diedit
    var grip = document.createElement('span');
    grip.className = 'item__grip';
    grip.textContent = '⠿';
    grip.title = 'Seret untuk mengurutkan';
    grip.setAttribute('aria-hidden', 'true');
    grip.addEventListener('mousedown', function () {
      if (prefs.sort === 'manual') li.draggable = true;
    });
    li.appendChild(grip);

    // checkbox
    var check = document.createElement('input');
    check.type = 'checkbox';
    check.className = 'item__check';
    check.checked = todo.done;
    check.setAttribute('aria-label', 'Tandai selesai');
    check.addEventListener('change', function () { toggleTodo(todo.id); });
    li.appendChild(check);

    // isi
    var body = document.createElement('div');
    body.className = 'item__body';

    var text = document.createElement('span');
    text.className = 'item__text';
    text.textContent = todo.text;
    text.contentEditable = 'true';
    text.spellcheck = false;
    text.addEventListener('blur', function () {
      var clean = text.textContent.trim();
      if (!clean) { removeTodo(todo.id); return; }
      if (clean === todo.text) return;
      updateTodo(todo.id, { text: clean.slice(0, 200) });
    });
    text.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); text.blur(); }
      else if (e.key === 'Escape') { text.textContent = todo.text; text.blur(); }
    });
    body.appendChild(text);

    var badges = document.createElement('div');
    badges.className = 'item__badges';

    // tenggat (klik untuk ubah)
    var dueBadge = document.createElement('label');
    var info = todo.due ? describeDue(todo.due) : null;
    dueBadge.className = 'badge badge--due' +
      (info && !todo.done ? ' badge--' + info.tone : '');
    dueBadge.title = 'Klik untuk mengubah tenggat';
    dueBadge.appendChild(document.createTextNode('📅 ' + (info ? info.text : 'Tenggat')));

    var dueInput = document.createElement('input');
    dueInput.type = 'date';
    dueInput.value = todo.due;
    dueInput.addEventListener('change', function () {
      updateTodo(todo.id, { due: dueInput.value });
    });
    dueBadge.addEventListener('click', function () {
      if (typeof dueInput.showPicker === 'function') {
        try { dueInput.showPicker(); } catch (err) { /* butuh gestur pengguna */ }
      }
    });
    dueBadge.appendChild(dueInput);
    badges.appendChild(dueBadge);

    // kategori (klik untuk memfilter)
    if (todo.category) {
      var cat = document.createElement('span');
      cat.className = 'badge badge--cat';
      cat.textContent = '🏷️ ' + todo.category;
      cat.title = 'Filter kategori ini';
      cat.addEventListener('click', function () {
        categoryFilter = categoryFilter === todo.category ? '' : todo.category;
        render();
      });
      badges.appendChild(cat);
    }

    // prioritas
    var prio = document.createElement('span');
    prio.className = 'badge badge--prio-' + todo.priority;
    prio.textContent = PRIORITY_LABEL[todo.priority];
    prio.title = 'Klik untuk mengganti prioritas';
    prio.style.cursor = 'pointer';
    prio.addEventListener('click', function () {
      var order = ['low', 'normal', 'high'];
      var next = order[(order.indexOf(todo.priority) + 1) % order.length];
      updateTodo(todo.id, { priority: next });
    });
    badges.appendChild(prio);

    body.appendChild(badges);
    li.appendChild(body);

    // hapus
    var del = document.createElement('button');
    del.type = 'button';
    del.className = 'item__delete';
    del.innerHTML = '&times;';
    del.title = 'Hapus tugas';
    del.setAttribute('aria-label', 'Hapus tugas');
    del.addEventListener('click', function () { removeTodo(todo.id); });
    li.appendChild(del);

    attachDrag(li);
    return li;
  }

  function render() {
    var items = visibleTodos();

    els.list.innerHTML = '';
    els.list.classList.toggle('is-unsorted', prefs.sort !== 'manual');
    items.forEach(function (t) { els.list.appendChild(buildItem(t)); });

    renderEmpty(items.length);
    renderStats();
    renderCategoryBar();
    renderCategoryOptions();
  }

  function renderEmpty(count) {
    els.empty.hidden = count > 0;
    if (count > 0) return;

    var title = 'Tidak ada tugas';
    var sub = '';

    if (todos.length === 0) {
      title = 'Belum ada tugas';
      sub = 'Tambahkan tugas pertamamu lewat kolom di atas.';
    } else if (query) {
      title = 'Tidak ada hasil';
      sub = 'Tidak ada tugas yang cocok dengan "' + query + '".';
    } else if (categoryFilter) {
      title = 'Kategori kosong';
      sub = 'Tidak ada tugas pada kategori "' + categoryFilter + '".';
    } else if (prefs.filter === 'done') {
      title = 'Belum ada yang selesai';
      sub = 'Centang sebuah tugas untuk menandainya selesai.';
    } else if (prefs.filter === 'overdue') {
      title = 'Tidak ada yang terlambat';
      sub = 'Semua tenggat masih aman. 👌';
    } else if (prefs.filter === 'today') {
      title = 'Tidak ada tenggat hari ini';
      sub = 'Hari ini santai — atau tetapkan tenggat baru.';
    } else {
      title = 'Semua tugas selesai!';
      sub = 'Kerja bagus. Waktunya istirahat. 🎉';
    }

    els.emptyTitle.textContent = title;
    els.emptySub.textContent = sub;
  }

  function renderStats() {
    var total = todos.length;
    var done = todos.filter(function (t) { return t.done; }).length;
    var active = total - done;
    var overdue = todos.filter(isOverdue).length;
    var dueToday = todos.filter(isDueToday).length;
    var pct = total ? Math.round((done / total) * 100) : 0;

    var CIRC = 2 * Math.PI * 20;
    els.ringFill.style.strokeDasharray = CIRC;
    els.ringFill.style.strokeDashoffset = CIRC * (1 - pct / 100);
    els.ringFill.style.stroke = pct === 100 ? 'var(--low)' : 'var(--accent)';
    els.ringLabel.textContent = pct + '%';

    if (!total) {
      els.progressTitle.textContent = 'Belum ada tugas';
      els.progressSub.textContent = 'Tambahkan tugas pertamamu di bawah';
    } else if (!active) {
      els.progressTitle.textContent = 'Semua beres! 🎉';
      els.progressSub.textContent = done + ' tugas selesai';
    } else {
      els.progressTitle.textContent = active + ' tugas menunggu';
      els.progressSub.textContent = done + ' dari ' + total + ' tugas selesai' +
        (overdue ? ' · ' + overdue + ' terlambat' : '');
    }

    els.statActive.textContent = active;
    els.statToday.textContent = dueToday;
    els.statOverdue.textContent = overdue;

    els.counter.textContent = total === 0
      ? '0 tugas'
      : active + ' aktif · ' + done + ' selesai';

    els.clearDone.hidden = done === 0;
    els.toggleAll.textContent = active === 0 && total > 0
      ? 'Batalkan semua centang'
      : 'Tandai semua selesai';
    els.toggleAll.hidden = total === 0;
  }

  function renderCategoryBar() {
    els.catBar.hidden = !categoryFilter;
    if (categoryFilter) els.catName.textContent = categoryFilter;
  }

  function renderCategoryOptions() {
    var seen = {};
    var names = [];
    todos.forEach(function (t) {
      var key = t.category.toLowerCase();
      if (t.category && !seen[key]) { seen[key] = true; names.push(t.category); }
    });
    names.sort(function (a, b) { return a.localeCompare(b, 'id'); });
    els.categoryList.innerHTML = '';
    names.forEach(function (n) {
      var o = document.createElement('option');
      o.value = n;
      els.categoryList.appendChild(o);
    });
  }

  /* ==========================================================
     Drag & drop
     ========================================================== */
  var draggedId = null;

  function attachDrag(li) {
    li.addEventListener('dragstart', function (e) {
      if (prefs.sort !== 'manual') { e.preventDefault(); return; }
      draggedId = li.dataset.id;
      li.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
      try { e.dataTransfer.setData('text/plain', draggedId); } catch (err) { /* IE */ }
    });

    li.addEventListener('dragend', function () {
      li.classList.remove('is-dragging');
      li.draggable = false;
      clearDropMarkers();
      draggedId = null;
    });

    li.addEventListener('mouseup', function () { li.draggable = false; });

    li.addEventListener('dragover', function (e) {
      if (!draggedId || li.dataset.id === draggedId) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      var rect = li.getBoundingClientRect();
      var after = e.clientY > rect.top + rect.height / 2;
      clearDropMarkers();
      li.classList.add(after ? 'is-over-bottom' : 'is-over-top');
    });

    li.addEventListener('dragleave', function () {
      li.classList.remove('is-over-top', 'is-over-bottom');
    });

    li.addEventListener('drop', function (e) {
      e.preventDefault();
      if (!draggedId || li.dataset.id === draggedId) return;
      var rect = li.getBoundingClientRect();
      var after = e.clientY > rect.top + rect.height / 2;
      reorder(draggedId, li.dataset.id, after);
    });
  }

  function clearDropMarkers() {
    var marked = els.list.querySelectorAll('.is-over-top, .is-over-bottom');
    for (var i = 0; i < marked.length; i++) {
      marked[i].classList.remove('is-over-top', 'is-over-bottom');
    }
  }

  function reorder(dragId, targetId, after) {
    var from = findIndex(dragId);
    if (from === -1) return;
    var moved = todos.splice(from, 1)[0];
    var to = findIndex(targetId);
    if (to === -1) { todos.splice(from, 0, moved); return; }
    todos.splice(after ? to + 1 : to, 0, moved);
    saveTodos();
    render();
  }

  /* ==========================================================
     Toast + undo
     ========================================================== */
  var toastTimer = null;
  var undoSnapshot = null;

  // tone: 'info' (bawaan) | 'ok' | 'err'
  function showToast(message, snapshot, tone) {
    undoSnapshot = snapshot || null;
    els.toastText.textContent = message;
    els.toastUndo.hidden = !snapshot;

    els.toast.classList.remove('toast--ok', 'toast--err');
    if (tone === 'ok' || tone === 'err') els.toast.classList.add('toast--' + tone);
    els.toastIcon.textContent = tone === 'ok' ? '✓' : tone === 'err' ? '⚠' : '';

    els.toast.hidden = false;
    requestAnimationFrame(function () { els.toast.classList.add('is-visible'); });

    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, tone === 'err' ? 7000 : 5000);
  }

  function hideToast() {
    els.toast.classList.remove('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.hidden = true; }, 220);
  }

  els.toastUndo.addEventListener('click', function () {
    if (!undoSnapshot) return;
    todos = undoSnapshot.map(normalize).filter(Boolean);
    undoSnapshot = null;
    saveTodos();
    render();
    hideToast();
  });

  /* ==========================================================
     Event: composer
     ========================================================== */
  els.form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = els.input.value.trim();
    if (!text) return;

    addTodo({
      text: text,
      priority: draftPriority,
      due: els.due.value,
      category: els.category.value.trim()
    });

    els.input.value = '';
    els.due.value = '';
    // kategori sengaja dipertahankan agar mudah menambah beberapa tugas sekaligus
    els.input.focus();
  });

  els.prioGroup.addEventListener('click', function (e) {
    var btn = e.target.closest('.prio__btn');
    if (!btn) return;
    draftPriority = btn.dataset.prio;
    var all = els.prioGroup.querySelectorAll('.prio__btn');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('is-active', all[i] === btn);
  });

  /* ==========================================================
     Event: toolbar
     ========================================================== */
  els.filterGroup.addEventListener('click', function (e) {
    var btn = e.target.closest('.chip');
    if (!btn) return;
    prefs.filter = btn.dataset.filter;
    savePrefs();
    syncFilterButtons();
    render();
  });

  function syncFilterButtons() {
    var chips = els.filterGroup.querySelectorAll('.chip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('is-active', chips[i].dataset.filter === prefs.filter);
    }
  }

  els.search.addEventListener('input', function () {
    query = els.search.value.trim();
    render();
  });

  els.search.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { els.search.value = ''; query = ''; render(); els.search.blur(); }
  });

  els.sort.addEventListener('change', function () {
    prefs.sort = els.sort.value;
    savePrefs();
    render();
  });

  els.catClear.addEventListener('click', function () {
    categoryFilter = '';
    render();
  });

  /* ==========================================================
     Event: footer
     ========================================================== */
  els.clearDone.addEventListener('click', function () {
    var doneCount = todos.filter(function (t) { return t.done; }).length;
    if (!doneCount) return;
    var snapshot = todos.slice();
    todos = todos.filter(function (t) { return !t.done; });
    saveTodos();
    render();
    showToast(doneCount + ' tugas selesai dihapus', snapshot);
  });

  els.toggleAll.addEventListener('click', function () {
    if (!todos.length) return;
    var snapshot = todos.slice();
    var makeDone = todos.some(function (t) { return !t.done; });
    todos.forEach(function (t) {
      t.done = makeDone;
      t.completedAt = makeDone ? (t.completedAt || Date.now()) : null;
    });
    saveTodos();
    render();
    showToast(makeDone ? 'Semua tugas ditandai selesai' : 'Semua centang dibatalkan', snapshot);
  });

  /* ==========================================================
     Panel Data (modal)
     ========================================================== */
  function exportFileName() { return 'daftar-tugas-' + todayKey() + '.json'; }

  function openDataModal() {
    var done = todos.filter(function (t) { return t.done; }).length;
    els.exportCount.textContent = todos.length + ' tugas' +
      (todos.length ? ' (' + (todos.length - done) + ' aktif, ' + done + ' selesai)' : '');
    els.exportName.textContent = exportFileName();
    els.dataModal.hidden = false;
    void els.dataModal.offsetWidth; // paksa reflow agar transisi masuk ikut berjalan
    els.dataModal.classList.add('is-open');
    els.doExport.focus();
  }

  function closeDataModal() {
    els.dataModal.classList.remove('is-open');
    setTimeout(function () { els.dataModal.hidden = true; }, 200);
    els.dataBtn.focus();
  }

  els.dataBtn.addEventListener('click', openDataModal);

  els.dataModal.addEventListener('click', function (e) {
    if (e.target.hasAttribute('data-close')) closeDataModal();
  });

  /* ---- ekspor ---- */
  els.doExport.addEventListener('click', function () {
    if (!todos.length) {
      showToast('Belum ada tugas untuk diekspor', null, 'err');
      return;
    }
    var blob = new Blob([JSON.stringify(todos, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = exportFileName();
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);

    closeDataModal();
    showToast(todos.length + ' tugas diunduh ke ' + exportFileName(), null, 'ok');
  });

  /* ---- impor ---- */
  function importFromFile(file) {
    if (!file) return;

    if (!/\.json$/i.test(file.name) && file.type !== 'application/json') {
      showToast('Berkas harus berformat .json — "' + truncate(file.name, 24) + '" tidak didukung', null, 'err');
      return;
    }

    var reader = new FileReader();

    reader.onerror = function () {
      showToast('Berkas gagal dibaca. Coba pilih ulang.', null, 'err');
    };

    reader.onload = function () {
      var parsed;
      try { parsed = JSON.parse(reader.result); } catch (e) { parsed = null; }

      if (!Array.isArray(parsed)) {
        showToast('Isi berkas tidak dikenali — gunakan berkas hasil ekspor aplikasi ini', null, 'err');
        return;
      }

      var incoming = parsed.map(normalize).filter(Boolean);
      if (!incoming.length) {
        showToast('Berkas terbaca, tapi tidak berisi tugas apa pun', null, 'err');
        return;
      }

      var snapshot = todos.slice();
      var existing = {};
      todos.forEach(function (t) { existing[t.id] = true; });

      var added = 0;
      incoming.forEach(function (t) {
        if (existing[t.id]) return;
        existing[t.id] = true;
        todos.push(t);
        added++;
      });

      var skipped = incoming.length - added;

      if (!added) {
        showToast('Semua ' + incoming.length + ' tugas sudah ada — tidak ada yang ditambahkan', null, 'ok');
        return;
      }

      saveTodos();
      render();
      closeDataModal();
      showToast(
        added + ' tugas diimpor' + (skipped ? ' · ' + skipped + ' duplikat dilewati' : ''),
        snapshot,
        'ok'
      );
    };

    reader.readAsText(file);
  }

  els.dropzone.addEventListener('click', function () { els.importFile.click(); });

  els.dropzone.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); els.importFile.click(); }
  });

  els.importFile.addEventListener('change', function () {
    importFromFile(els.importFile.files && els.importFile.files[0]);
    els.importFile.value = '';
  });

  ['dragenter', 'dragover'].forEach(function (evt) {
    els.dropzone.addEventListener(evt, function (e) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      els.dropzone.classList.add('is-dragover');
    });
  });

  ['dragleave', 'dragend'].forEach(function (evt) {
    els.dropzone.addEventListener(evt, function () {
      els.dropzone.classList.remove('is-dragover');
    });
  });

  els.dropzone.addEventListener('drop', function (e) {
    e.preventDefault();
    els.dropzone.classList.remove('is-dragover');
    importFromFile(e.dataTransfer.files && e.dataTransfer.files[0]);
  });

  // cegah browser membuka berkas jika dilepas di luar area seret
  ['dragover', 'drop'].forEach(function (evt) {
    document.addEventListener(evt, function (e) {
      if (!els.dropzone.contains(e.target)) e.preventDefault();
    });
  });

  /* ==========================================================
     Tema
     ========================================================== */
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    els.themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
    prefs.theme = theme;
    savePrefs();
  }

  els.themeToggle.addEventListener('click', function () {
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  });

  /* ==========================================================
     Pintasan keyboard
     ========================================================== */
  document.addEventListener('keydown', function (e) {
    // Esc menutup panel Data lebih dulu, apa pun elemen yang sedang fokus
    if (e.key === 'Escape' && !els.dataModal.hidden) {
      e.preventDefault();
      closeDataModal();
      return;
    }
    if (!els.dataModal.hidden) return;

    var el = document.activeElement;
    var typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' ||
      el.tagName === 'SELECT' || el.isContentEditable);
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === '/') { e.preventDefault(); els.search.focus(); els.search.select(); }
    else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); els.input.focus(); }
  });

  /* ==========================================================
     Inisialisasi
     ========================================================== */
  applyTheme(prefs.theme ||
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

  els.sort.value = prefs.sort;
  syncFilterButtons();

  els.today.textContent = new Date().toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  render();
  els.input.focus();
})();
