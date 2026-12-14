(() => {
  const api = window.CascadePriceLimit, options = document.querySelector('#cascadeOptions'), example = document.querySelector('#cascadeExample');
  const presets = [null, 10, 20, 30, 40];
  const manualToggle = document.querySelector('#cascadeManualOverride');
  let manualChoice = api.get().allowManualOverride;
  let saved = api.get(), choice = saved.enabled ? saved.percent : null, custom = saved.enabled && !presets.includes(saved.percent) ? String(saved.percent) : '', mode = presets.includes(choice) ? 'preset' : 'custom';
  const money = n => `£${n.toFixed(2)}`;
  const escape = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const draft = () => mode === 'custom' ? (custom.trim() && Number(custom) >= 0.1 && Number(custom) <= 100 ? Number(custom) : NaN) : choice;
  function render(reset = false, preserveOptions = false) {
    if (reset) { saved = api.get(); manualChoice = saved.allowManualOverride; choice = saved.enabled ? saved.percent : null; mode = presets.includes(choice) ? 'preset' : 'custom'; custom = mode === 'custom' ? String(choice) : ''; }
    const value = draft(), dirty = value !== (saved.enabled ? saved.percent : null) || manualChoice !== saved.allowManualOverride;
    manualToggle.checked = manualChoice;
    document.querySelector('#cascadeManualStatus').textContent = manualChoice ? 'ON' : 'OFF';
    if (!preserveOptions) options.innerHTML = '<legend>Limit above the best eligible supplier price</legend>' + presets.map(v => `<label class="override-tile"><input type="radio" name="cascadeLimit" value="${v === null ? 'off' : v}" ${mode === 'preset' && value === v ? 'checked' : ''}><span class="tile-check"></span><span class="tile-value">${v === null ? 'OFF' : '+' + v + '%'}</span><span class="tile-note">${v === null ? 'No automatic price limit applied' : 'Above best eligible price'}</span>${(saved.enabled ? saved.percent === v : v === null) ? '<span class="saved-tag">Saved</span>' : ''}</label>`).join('') + `<label class="override-tile"><input type="radio" name="cascadeLimit" value="custom" ${mode === 'custom' ? 'checked' : ''}><span class="tile-check"></span><span class="tile-value">Other</span><span class="custom-field"><input id="cascadeCustom" type="number" min="0.1" max="100" step="any" placeholder="e.g. 7.5" value="${escape(custom)}" aria-label="Other Cascade limit percentage"><span>%</span></span>${saved.enabled && !presets.includes(saved.percent) ? '<span class="saved-tag">Saved</span>' : ''}</label>`;
    document.querySelector('#cascadeError').hidden = mode !== 'custom' || !Number.isNaN(value) || !custom.trim();
    document.querySelector('#cascadeUnsaved').hidden = !dirty;
    document.querySelector('#cascadeDiscard').disabled = !dirty;
    document.querySelector('#cascadeSave').disabled = !dirty || Number.isNaN(value);
    const rows = [{name:'Alliance',price:6.99},{name:'OTCD',price:6.99},{name:'Phoenix',price:8.76},{name:'AAH',price:22.80}];
    if (value === null) example.innerHTML = '<div><strong>Price limit for cascading is off.</strong><p>Cascade will continue through suppliers using the existing ordering rules. No supplier will be blocked by this setting.</p></div>';
    else if (Number.isNaN(value)) example.innerHTML = '<span>Enter a valid percentage to see the example.</span>';
    else {
      const result = api.calculate(rows, {enabled:true,percent:value});
      example.innerHTML = `<div style="width:100%"><strong>Example: Supplier prices for a product</strong><div class="formula-calc"><div class="formula-part"><span class="meta-label">Best Eligible Price</span><strong>${money(result.best)}</strong></div><div class="formula-part"><span class="meta-label">Your Cascade Limit</span><strong>+${value}%</strong></div><div class="formula-part result"><span class="meta-label">Maximum automatic price</span><strong>${money(result.max)}</strong></div></div></div>`;
    }
    const rowsEl = document.querySelector('#cascadeAuditRows');
    rowsEl.innerHTML = api.getAudit().map(x => `<tr><td>${escape(new Date(x.date).toLocaleString('en-GB'))}</td><td>${escape(x.user || 'Not recorded')}</td><td>${escape(x.action)}${x.details ? `<details><summary>Details</summary><dl>${Object.entries(x.details).map(([k,v]) => `<dt>${escape(k)}</dt><dd>${escape(v)}</dd>`).join('')}<dt>Changed By</dt><dd>${escape(x.user || 'Not recorded')}</dd><dt>Date &amp; Time</dt><dd>${escape(new Date(x.date).toLocaleString('en-GB'))}</dd></dl></details>` : ''}</td><td>${escape(x.status)}</td><td>${escape(x.limit)}</td></tr>`).join('') || '<tr><td colspan="5">No price limit for cascading history yet.</td></tr>';
  }
  options.addEventListener('change', e => { if (e.target.name === 'cascadeLimit') { mode = e.target.value === 'custom' ? 'custom' : 'preset'; choice = e.target.value === 'off' ? null : Number(e.target.value); render(); if (mode === 'custom') document.querySelector('#cascadeCustom').focus(); } });
  options.addEventListener('input', e => { if (e.target.id === 'cascadeCustom') { custom = e.target.value; mode = 'custom'; options.querySelector('input[name="cascadeLimit"][value="custom"]').checked = true; render(false, true); } });
  manualToggle.addEventListener('change', () => { manualChoice = manualToggle.checked; render(false, true); });
  document.querySelector('#cascadeDiscard').addEventListener('click', () => render(true));
  document.querySelector('#cascadeSave').addEventListener('click', () => { const value = draft(); if (Number.isNaN(value)) return; const error = document.querySelector('#cascadeStorageError'); error.hidden = true; try { api.save(value, sessionStorage.getItem('cascade.activeUser') || 'Not recorded', manualChoice); render(true); } catch (_) { error.hidden = false; } });
  window.renderCascadeSettings = render;
  render(true);
})();
