/* 门市一览：本地搜索过滤 */
(function () {
  const root = document.getElementById('pns-store-root');
  const input = document.getElementById('pns-store-q');
  const empty = document.getElementById('pns-store-empty');
  if (!root || !input) return;

  const sections = [...root.querySelectorAll('.pns-store-district')];
  const items = [...root.querySelectorAll('.pns-store')];

  const apply = () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    sections.forEach((sec) => {
      let n = 0;
      sec.querySelectorAll('.pns-store').forEach((li) => {
        const hit = !q || li.textContent.toLowerCase().includes(q) || sec.dataset.district.toLowerCase().includes(q);
        li.style.display = hit ? '' : 'none';
        if (hit) n++;
      });
      sec.style.display = n ? '' : 'none';
      shown += n;
    });
    if (empty) empty.style.display = shown ? 'none' : 'block';
  };

  input.addEventListener('input', apply);
  apply();
})();
