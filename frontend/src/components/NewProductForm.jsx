import { useState, useRef } from 'react';
import { marketplace, upload } from '../api.js';
import { theme } from '../theme.js';
import { t } from '../translations.js';



const grades = ['Grade 1', 'Grade 2', 'Grade 3'];
const regions = ['Arusha','Dodoma','Iringa','Kilosa','Mbeya','Morogoro','Mwanza','Shinyanga','Tanga','Manyara'];
const packingOptions = ['50kg bag','90kg bag','100kg sack','Bulk'];

// Packaging → kg per bag for the Bags Breakdown calculator (kg = null for Bulk)
const bagTypes = [
  { label: '50kg bag', kg: 50 },
  { label: '90kg bag', kg: 90 },
  { label: '100kg sack', kg: 100 },
  { label: 'Bulk', kg: null }
];

export const NewProductForm = ({ user, notify, onCreated }) => {
  const [form, setForm] = useState({
    productName: '', grade: 'Grade 1', moisture: '', foreignMatter: '',
    brokenRatio: '', packing: '50kg bag', quantityMt: '', priceTzs: '', pricePerKg: '',
    region: '', description: '', harvestDate: '', storage: '',
    certification: '', images: []
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [imgUrl, setImgUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const update = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  // Bidirectional sync: Price per KG <-> Price per MT (1 MT = 1000 KG)
  const updatePricePerKg = (kg) => {
    setForm(prev => ({
      ...prev,
      pricePerKg: kg,
      priceTzs: kg ? String(Math.round(Number(kg) * 1000)) : ''
    }));
  };

  const updatePriceTzs = (tzs) => {
    setForm(prev => ({
      ...prev,
      priceTzs: tzs,
      pricePerKg: tzs ? String((Number(tzs) / 1000).toFixed(2)) : ''
    }));
  };

  // Auto-calculated commercial summary
  const fmtTZS = (n) => isFinite(n) && n > 0 ? 'TZS ' + Number(n).toLocaleString('en-US') : '—';
  const priceTzsNum = Number(form.priceTzs) || 0;
  const qtyMtNum = Number(form.quantityMt) || 0;
  const totalValueTzs = qtyMtNum * priceTzsNum;

  // Bags Breakdown: total bags per packaging type for logistics planning
  const qtyKg = qtyMtNum * 1000;
  const bagRows = bagTypes.map(b => {
    if (b.kg === null) {
      return { label: b.label, bagsPerMT: null, total: qtyMtNum > 0 ? `${qtyMtNum.toLocaleString('en-US')} MT` : null };
    }
    const bagsPerMT = 1000 / b.kg;
    const totalBags = qtyKg / b.kg;
    return {
      label: b.label,
      bagsPerMT: Number.isInteger(bagsPerMT) ? String(bagsPerMT) : `~${bagsPerMT.toFixed(1)}`,
      total: Number.isInteger(totalBags) ? totalBags.toLocaleString('en-US') : `~${Math.ceil(totalBags).toLocaleString('en-US')}`
    };
  });

  const addImage = (img) => {
    if (!img || form.images.length >= 5) return;
    setForm(prev => ({ ...prev, images: [...prev.images, img] }));
  };

  const removeImage = (idx) => {
    setForm(prev => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }));
  };

  // Upload product images to the backend (multer)
  const handleFileUpload = async (files) => {
    if (!files || files.length === 0) return;
    const remaining = 5 - form.images.length;
    if (remaining <= 0) {
      setError('Maximum 5 images allowed.');
      return;
    }
    const toUpload = Array.from(files).slice(0, remaining);
    setUploading(true);
    setError(null);
    try {
      const res = await upload.images(toUpload);
      setForm(prev => ({ ...prev, images: [...prev.images, ...res.urls] }));
    } catch (err) {
      setError(err.body?.error || err.message || 'Image upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const showError = (msg) => {
    setError(msg);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!form.productName.trim()) return showError('Product name is required.');
    if (!form.region) return showError('Region is required.');
    if (!form.quantityMt || Number(form.quantityMt) <= 0) return showError('Valid quantity (MT) is required.');
    if (!form.priceTzs || Number(form.priceTzs) <= 0) return showError('Valid price (TZS) is required.');
    if (!form.moisture || Number(form.moisture) < 0) return showError('Moisture percentage is required.');
    if (!form.harvestDate) return showError('Harvest date is required.');

    const payload = {
      productName: form.productName.trim(), grade: form.grade,
      moisture: Number(form.moisture), foreignMatter: Number(form.foreignMatter) || 0,
      brokenRatio: Number(form.brokenRatio) || 0, packing: form.packing,
      quantityMt: Number(form.quantityMt), priceTzs: Number(form.priceTzs),
      region: form.region, description: form.description.trim() || form.productName.trim(),
      harvestDate: form.harvestDate, storage: form.storage.trim() || 'Standard warehouse',
      certification: form.certification.trim() || '', images: form.images
    };

    setLoading(true);
    try {
      await marketplace.createProduct(payload);
      notify('Product listed in marketplace!');
      onCreated?.();
    } catch (err) {
      const details = err.body?.details;
      showError(details?.length ? details.join('; ') : (err.body?.error || err.message || 'Failed to create product.'));
    } finally { setLoading(false); }
  };

  const S = { width: '100%', background: theme.sidebar, border: `1px solid ${theme.cardBorder}`, borderRadius: 8, padding: '10px 12px', color: theme.text, fontSize: 13 };
  const L = { fontSize: 12, color: theme.textMuted, display: 'block', marginBottom: 4 };

  return (
    <div style={{ maxWidth: 680 }}>
      <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 8, color: theme.text }}>Declare Production Batch</div>
      <div style={{ fontSize: 13, color: theme.textMuted, marginBottom: 20 }}>Upload your commodity with all quality and commercial details required by buyers.</div>

      {error && <div style={{ background: 'rgba(231,76,60,0.1)', border: `1px solid ${theme.red}`, borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: theme.red, fontSize: 13 }}>{error}</div>}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ background: theme.card, borderRadius: 16, padding: 24, border: `1px solid ${theme.cardBorder}` }}>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: theme.accent }}>Product Identity</div>
          <div style={{ display: 'grid', gap: 14 }}>
            <div><label style={L}>Product Name / Crop *</label><input style={S} placeholder="e.g. Premium White Maize" value={form.productName} onChange={e => update('productName', e.target.value)} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div><label style={L}>Grade *</label><select style={S} value={form.grade} onChange={e => update('grade', e.target.value)}>{grades.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
              <div><label style={L}>Region *</label><select style={S} value={form.region} onChange={e => update('region', e.target.value)}><option value="">-- Select --</option>{regions.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
            </div>
            <div><label style={L}>Packing *</label><select style={S} value={form.packing} onChange={e => update('packing', e.target.value)}>{packingOptions.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
          </div>
        </div>

        <div style={{ background: theme.card, borderRadius: 16, padding: 24, border: `1px solid ${theme.cardBorder}` }}>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: theme.gold }}>Quality Profile (Buyer Requirements)</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
            <div><label style={L}>Moisture (%) *</label><input type="number" step="0.1" min="0" max="100" style={S} placeholder="13.0" value={form.moisture} onChange={e => update('moisture', e.target.value)} /></div>
            <div><label style={L}>Foreign Matter (%)</label><input type="number" step="0.1" min="0" max="100" style={S} placeholder="0.8" value={form.foreignMatter} onChange={e => update('foreignMatter', e.target.value)} /></div>
            <div><label style={L}>Broken Ratio (%)</label><input type="number" step="0.1" min="0" max="100" style={S} placeholder="1.2" value={form.brokenRatio} onChange={e => update('brokenRatio', e.target.value)} /></div>
          </div>
        </div>

        <div style={{ background: theme.card, borderRadius: 16, padding: 24, border: `1px solid ${theme.cardBorder}` }}>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: theme.blue }}>{t('commercialTerms')}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div><label style={L}>{t('quantity')}</label><input type="number" step="0.1" min="0.1" style={S} placeholder="120" value={form.quantityMt} onChange={e => update('quantityMt', e.target.value)} /></div>
            <div><label style={L}>{t('pricePerKg')}</label><input type="number" step="0.01" min="1" style={S} placeholder="680" value={form.pricePerKg} onChange={e => updatePricePerKg(e.target.value)} /></div>
            <div><label style={L}>{t('price')}</label><input type="number" step="10" min="1000" style={S} placeholder="680000" value={form.priceTzs} onChange={e => updatePriceTzs(e.target.value)} /></div>
            <div style={{ background: theme.sidebar, border: `1px solid ${theme.cardBorder}`, borderRadius: 8, padding: '10px 12px' }}>
              <label style={L}>{t('totalValue')}</label>
              <div style={{ fontSize: 16, fontWeight: 700, color: theme.accent }}>{fmtTZS(totalValueTzs)}</div>
              <div style={{ fontSize: 10, color: theme.textDim, marginTop: 2 }}>{qtyMtNum > 0 && priceTzsNum > 0 ? `${qtyMtNum} MT × ${priceTzsNum.toLocaleString('en-US')} TZS/MT` : t('calcHint')}</div>
            </div>
          </div>
          <div style={{ marginTop: 18, borderTop: `1px solid ${theme.cardBorder}`, paddingTop: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10, color: theme.text }}>📦 {t('bagsBreakdown')}</div>
            <div style={{ border: `1px solid ${theme.cardBorder}`, borderRadius: 10, overflow: 'hidden' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr 1fr', background: theme.sidebar, padding: '8px 12px', fontSize: 11, color: theme.textMuted, fontWeight: 700 }}>
                <div>{t('packagingCol')}</div>
                <div style={{ textAlign: 'right' }}>{t('bagsPerMT')}</div>
                <div style={{ textAlign: 'right' }}>{t('totalBags')}</div>
              </div>
              {bagRows.map(row => {
                const isSelected = row.label === form.packing;
                return (
                  <div key={row.label} style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr 1fr', padding: '7px 12px', fontSize: 12, borderTop: `1px solid ${theme.cardBorder}`, background: isSelected ? 'rgba(52,152,219,0.12)' : 'transparent', color: theme.text }}>
                    <div style={{ fontWeight: isSelected ? 700 : 500, color: isSelected ? theme.blue : theme.text }}>{row.label}{isSelected ? ' ✓' : ''}</div>
                    <div style={{ textAlign: 'right', color: theme.textMuted }}>{row.bagsPerMT === null ? '—' : row.bagsPerMT}</div>
                    <div style={{ textAlign: 'right', fontWeight: 600 }}>{row.total === null ? '—' : row.total}</div>
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: 10, color: theme.textDim, marginTop: 6 }}>{qtyMtNum > 0 ? t('bagsCalcNote') : t('calcHint')}</div>
          </div>

        </div>

        <div style={{ background: theme.card, borderRadius: 16, padding: 24, border: `1px solid ${theme.cardBorder}` }}>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: theme.textMuted }}>Additional Details</div>
          <div style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div><label style={L}>Harvest Date *</label><input type="date" style={S} value={form.harvestDate} onChange={e => update('harvestDate', e.target.value)} /></div>
              <div><label style={L}>Storage Method</label><input style={S} placeholder="Ventilated warehouse" value={form.storage} onChange={e => update('storage', e.target.value)} /></div>
            </div>
            <div><label style={L}>Certification</label><input style={S} placeholder="SGS Certified, TBS Approved" value={form.certification} onChange={e => update('certification', e.target.value)} /></div>
            <div><label style={L}>Description *</label><textarea style={{...S, minHeight:80, resize:'vertical'}} placeholder="Quality, origin, special attributes..." value={form.description} onChange={e => update('description', e.target.value)} /></div>
          </div>
        </div>

        <div style={{ background: theme.card, borderRadius: 16, padding: 24, border: `1px solid ${theme.cardBorder}` }}>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: theme.accent }}>🖼️ {t('images')}</div>
          <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 12 }}>{t('uploadText')}</div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            {[
  {name:'Maize',img:'maize',tKey:'cropMaize'},{name:'Rice',img:'rice',tKey:'cropRice'},{name:'Sorghum',img:'sorghum',tKey:'cropSorghum'},
  {name:'Beans',img:'beans',tKey:'cropBeans'},{name:'Sesame',img:'sesame',tKey:'cropSesame'},{name:'Coffee',img:'coffee',tKey:'cropCoffee'},
  {name:'Groundnuts',img:'groundnuts',tKey:'cropGroundnuts'},{name:'Sunflower',img:'sunflower',tKey:'cropSunflower'},
  {name:'Millet',img:'millet',tKey:'cropMillet'},{name:'Wheat',img:'wheat',tKey:'cropWheat'}
].map(crop => (
              <button key={crop.name} type="button" onClick={() => addImage(crop.name)}
                disabled={form.images.length >= 5}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px', fontSize: 12, fontWeight: 600, border: `1px solid ${theme.cardBorder}`, borderRadius: 10, background: theme.sidebar, color: theme.text, cursor: form.images.length >= 5 ? 'not-allowed' : 'pointer', opacity: form.images.length >= 5 ? 0.5 : 1 }}>
                <img src={`/images/crops/${crop.img}.jpg`} alt={crop.name} style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
                  onError={e => e.target.style.display = 'none'} />
                {t(crop.tKey)}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <input type="url" style={{ flex: 1, ...S }} placeholder={t('orPasteUrl')}
              value={imgUrl}
              onChange={e => setImgUrl(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addImage(imgUrl.trim());
                  setImgUrl('');
                }
              }} />
            <button type="button" onClick={() => { addImage(imgUrl.trim()); setImgUrl(''); }}
              disabled={!imgUrl.trim() || form.images.length >= 5}
              style={{ padding: '10px 16px', background: (!imgUrl.trim() || form.images.length >= 5) ? theme.textDim : theme.accent, border: 'none', borderRadius: 8, color: theme.bg, cursor: (!imgUrl.trim() || form.images.length >= 5) ? 'not-allowed' : 'pointer', fontWeight: 600, fontSize: 13 }}>
              {t('add')}
            </button>
          </div>

          {!imgUrl.trim() && form.images.length < 5 && (
            <div style={{ fontSize: 11, color: theme.textDim, marginBottom: 8 }}>{t('urlHint')}</div>
          )}

          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <input ref={fileInputRef} type="file" accept="image/*" multiple style={{ display: 'none' }}
              onChange={e => handleFileUpload(e.target.files)} />
            <button type="button" onClick={() => fileInputRef.current?.click()}
              disabled={uploading || form.images.length >= 5}
              style={{ flex: 1, padding: '10px 16px', background: (uploading || form.images.length >= 5) ? theme.textDim : theme.sidebar, border: `1px solid ${theme.cardBorder}`, borderRadius: 8, color: theme.text, cursor: (uploading || form.images.length >= 5) ? 'not-allowed' : 'pointer', fontWeight: 600, fontSize: 13 }}>
              {uploading ? t('uploading') : `📁 ${t('uploadImages')}`}
            </button>
          </div>

          {form.images.length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {form.images.map((img, i) => (
                <div key={i} style={{ position: 'relative', background: theme.sidebar, border: `1px solid ${theme.cardBorder}`, borderRadius: 10, padding: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                  {img.startsWith('http') ? (
                    <img src={img} alt={img.split('/').pop() || 'product'} style={{ width: 56, height: 56, borderRadius: 8, objectFit: 'cover' }}
                      onError={e => { e.target.style.display = 'none'; }} />
                  ) : (
                    <span style={{ fontSize: 18 }}>{img}</span>
                  )}
                  <button type="button" onClick={() => removeImage(i)}
                    style={{ background: 'transparent', border: 'none', color: theme.red, cursor: 'pointer', fontSize: 14, lineHeight: 1 }}>×</button>
                </div>
              ))}
            </div>
          )}
          <div style={{ fontSize: 11, color: theme.textDim, marginTop: 6 }}>{form.images.length}/5 {t('imagesCount')}</div>
        </div>

        <button type="submit" disabled={loading} style={{ background: loading ? theme.textDim : theme.accent, border: 'none', borderRadius: 12, padding: '14px 24px', fontWeight: 700, fontSize: 15, color: theme.bg, cursor: loading ? 'not-allowed' : 'pointer' }}>
          {loading ? t('processing') : t('listOnMarketplace')}
        </button>
      </form>
    </div>
  );
};