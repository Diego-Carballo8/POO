
const BASE_URL = 'http://localhost:3000/api';

async function apiFetch(endpoint, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(BASE_URL + endpoint, opts);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

const DB = {
  async get(col) {
    try { return await apiFetch('/' + col); }
    catch (e) { console.error('Error al obtener ' + col, e); return []; }
  },
  async insert(col, doc) {
    try { return await apiFetch('/' + col, 'POST', doc); }
    catch (e) { console.error('Error al insertar en ' + col, e); throw e; }
  },
  async delete(col, id) {
    try { return await apiFetch('/' + col + '/' + id, 'DELETE'); }
    catch (e) { console.error('Error al eliminar de ' + col, e); throw e; }
  }
};

let currentUser = null;

function saveSession(user) { localStorage.setItem('session', JSON.stringify(user)); currentUser = user; }
function loadSession() { try { return JSON.parse(localStorage.getItem('session')); } catch { return null; } }
function clearSession() { localStorage.removeItem('session'); currentUser = null; }

const MODULES = [
  { id: 'productos',   label: 'PRODUCTOS',   icon: '📦', color: 'card-c2', desc: 'Catálogo de productos, precios y existencias.' },
  { id: 'proveedores', label: 'PROVEEDORES', icon: '🚚', color: 'card-c3', desc: 'Directorio de proveedores y contactos.' },
  { id: 'inventario',  label: 'INVENTARIO',  icon: '📋', color: 'card-c4', desc: 'Stock actual, mínimos y alertas.' },
  { id: 'movimientos', label: 'MOVIMIENTOS', icon: '🔄', color: 'card-c5', desc: 'Entradas, salidas y ajustes de inventario.' },
  { id: 'compras',     label: 'COMPRAS',     icon: '📥', color: 'card-c1', desc: 'Registro de compras a proveedores.' },
  { id: 'ventas',      label: 'VENTAS',      icon: '💰', color: 'card-c6', desc: 'Registro de transacciones y totales.' },
  { id: 'reportes',    label: 'REPORTES',    icon: '📊', color: 'card-c2', desc: 'Análisis de ventas e inventario.' },
];

const PERMISOS = {
  empleado:   ['productos', 'inventario', 'movimientos', 'ventas'],
  proveedor:  ['proveedores', 'compras'],
  supervisor: ['productos', 'proveedores', 'inventario', 'movimientos', 'compras', 'ventas', 'reportes'],
  admin:      ['productos', 'proveedores', 'inventario', 'movimientos', 'compras', 'ventas', 'reportes'],
};

function switchTab(tab) {
  document.getElementById('login-panel').style.display    = tab === 'login'    ? '' : 'none';
  document.getElementById('register-panel').style.display = tab === 'register' ? '' : 'none';
  document.querySelectorAll('.auth-tab').forEach((el, i) => {
    el.classList.toggle('active', (tab === 'login' && i === 0) || (tab === 'register' && i === 1));
  });
}

async function doLogin() {
  const nombre   = document.getElementById('l-nombre').value.trim();
  const password = document.getElementById('l-password').value;
  const msg      = document.getElementById('login-msg');
  msg.className  = 'auth-msg'; msg.textContent = '';
  if (!nombre || !password) { showMsg(msg, 'Completa todos los campos.', 'error'); return; }
  try {
    const user = await apiFetch('/usuarios/login', 'POST', { nombre, password });
    saveSession(user);
    document.getElementById('l-nombre').value = '';
    document.getElementById('l-password').value = '';
    enterApp();
  } catch (e) {
    showMsg(msg, 'Usuario o contraseña incorrectos.', 'error');
  }
}

async function doRegister() {
  const nombre   = document.getElementById('r-nombre').value.trim();
  const rol      = document.getElementById('r-rol').value;
  const password = document.getElementById('r-password').value;
  const msg      = document.getElementById('register-msg');
  msg.className  = 'auth-msg'; msg.textContent = '';
  if (!nombre || !rol || !password) { showMsg(msg, 'Completa todos los campos.', 'error'); return; }
  if (password.length < 4) { showMsg(msg, 'La contraseña debe tener al menos 4 caracteres.', 'error'); return; }
  try {
    await apiFetch('/usuarios/registro', 'POST', { nombre, rol, password });
    showMsg(msg, 'Cuenta creada. Ahora inicia sesión.', 'success');
    setTimeout(() => {
      document.getElementById('l-nombre').value = nombre;
      document.getElementById('r-nombre').value = '';
      document.getElementById('r-rol').value = '';
      document.getElementById('r-password').value = '';
      document.getElementById('register-msg').className = 'auth-msg';
      switchTab('login');
    }, 1100);
  } catch (e) {
    showMsg(msg, 'Error al registrar: ' + e.message, 'error');
  }
}

function doLogout() {
  clearSession();
  document.getElementById('app-section').style.display  = 'none';
  document.getElementById('auth-section').style.display = 'flex';
  document.getElementById('l-nombre').value = '';
  document.getElementById('l-password').value = '';
  document.getElementById('login-msg').className = 'auth-msg';
  switchTab('login');
}

function enterApp() {
  const user = currentUser || loadSession();
  if (!user) return;
  currentUser = user;
  document.getElementById('auth-section').style.display = 'none';
  document.getElementById('app-section').style.display  = 'block';
  document.getElementById('user-avatar').textContent       = user.nombre.charAt(0).toUpperCase();
  document.getElementById('user-name-display').textContent = user.nombre;
  document.getElementById('user-role-display').textContent = user.rol;
  renderDashboard(user.rol);
}

function renderDashboard(rol) {
  const permisos = PERMISOS[rol] || [];
  const grid = document.getElementById('cards-grid');
  grid.innerHTML = '';
  MODULES.forEach(mod => {
    const allowed = permisos.includes(mod.id);
    const div = document.createElement('div');
    div.className = `module-card ${mod.color}${allowed ? '' : ' locked'}`;
    div.innerHTML = `
      <div class="card-header"><span>${mod.icon}</span></div>
      <div class="card-body"><h3>${mod.label}</h3><p>${mod.desc}</p></div>`;
    if (allowed) div.onclick = () => openModal('modal-' + mod.id);
    grid.appendChild(div);
  });
}

function openModal(id) { document.getElementById(id).classList.add('open'); refreshTable(id); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
function toggleForm(id) { document.getElementById(id).classList.toggle('open'); }

document.querySelectorAll('.modal-overlay').forEach(el => {
  el.addEventListener('click', e => { if (e.target === el) el.classList.remove('open'); });
});

async function refreshTable(modalId) {
  const map = {
    'modal-productos'  : renderProductos,
    'modal-proveedores': renderProveedores,
    'modal-inventario' : renderInventario,
    'modal-movimientos': renderMovimientos,
    'modal-compras'    : renderCompras,
    'modal-ventas'     : renderVentas,
  };
  if (map[modalId]) await map[modalId]();
}

async function renderProductos() {
  try {
    const rows = await DB.get('productos');
    document.getElementById('tbody-productos').innerHTML = rows.length ? rows.map(r => `
      <tr>
        <td><code>PRD-${r._id}</code></td><td>${r.nombre}</td><td>${r.categoria || '—'}</td>
        <td>$${parseFloat(r.precio).toFixed(2)}</td><td>${r.stock}</td>
        <td><button class="btn-sm btn-delete" onclick="deleteRow('productos','${r._id}','modal-productos')">Eliminar</button></td>
      </tr>`).join('') : '<tr><td colspan="6"><div class="empty-state">Sin productos registrados</div></td></tr>';
  } catch (e) {
    console.error('Error renderizando productos:', e);
  }
}

async function renderProveedores() {
  try {
    const rows = await DB.get('proveedores');
    document.getElementById('tbody-proveedores').innerHTML = rows.length ? rows.map(r => `
      <tr>
        <td><code>PV-${r._id}</code></td><td>${r.nombre}</td><td>${r.telefono || '—'}</td><td>${r.correo || '—'}</td>
        <td><button class="btn-sm btn-delete" onclick="deleteRow('proveedores','${r._id}','modal-proveedores')">Eliminar</button></td>
      </tr>`).join('') : '<tr><td colspan="5"><div class="empty-state">Sin proveedores registrados</div></td></tr>';
  } catch (e) {
    console.error('Error renderizando proveedores:', e);
  }
}

async function renderInventario() {
  try {
    const rows = await DB.get('inventario');
    document.getElementById('tbody-inventario').innerHTML = rows.length ? rows.map(r => {
      const bajo = r.stock_actual <= r.stock_minimo;
      return `<tr>
        <td><code>INV-${r._id}</code></td><td><code>PRD-${r.id_producto}</code></td>
        <td class="${bajo ? 'stock-low' : 'stock-ok'}">${r.stock_actual}</td><td>${r.stock_minimo}</td>
        <td><span class="badge" style="${bajo ? 'background:#ffebee;color:#c62828' : 'background:#e8f5e9;color:#2e7d32'}">${bajo ? '⚠ BAJO' : '✓ OK'}</span></td>
        <td><button class="btn-sm btn-delete" onclick="deleteRow('inventario','${r._id}','modal-inventario')">Eliminar</button></td>
      </tr>`;
    }).join('') : '<tr><td colspan="6"><div class="empty-state">Sin registros de inventario</div></td></tr>';
  } catch (e) {
    console.error('Error renderizando inventario:', e);
  }
}

async function renderMovimientos() {
  try {
    const rows = await DB.get('movimientos');
    document.getElementById('tbody-movimientos').innerHTML = rows.length ? rows.map(r => `
      <tr>
        <td><code>MV-${r._id}</code></td><td>${r.fecha_movimiento}</td>
        <td><span class="badge badge-${r.tipo}">${r.tipo}</span></td>
        <td>${r.cantidad}</td><td><code>PRD-${r.id_producto}</code></td>
        <td><button class="btn-sm btn-delete" onclick="deleteRow('movimientos','${r._id}','modal-movimientos')">Eliminar</button></td>
      </tr>`).join('') : '<tr><td colspan="6"><div class="empty-state">Sin movimientos registrados</div></td></tr>';
  } catch (e) {
    console.error('Error renderizando movimientos:', e);
  }
}

async function renderVentas() {
  try {
    const rows = await DB.get('ventas');
    document.getElementById('tbody-ventas').innerHTML = rows.length ? rows.map(r => {
      const puedeAnular = r.estado !== 'anulada';
      return `<tr>
        <td><code>VT-${r._id}</code></td><td>${r.fecha}</td>
        <td>$${parseFloat(r.total).toFixed(2)}</td><td><code>USR-${r.id_usuario}</code></td>
        <td><span class="badge" style="background:${puedeAnular ? '#e3f2fd' : '#ffebee'}; color:${puedeAnular ? '#1976d2' : '#c62828'}">${r.estado || 'completada'}</span></td>
        <td>
          ${puedeAnular ? `<button class="btn-sm btn-primary" onclick="anularVenta('${r._id}')">Anular</button>` : ''}
          <button class="btn-sm btn-delete" onclick="deleteRow('ventas','${r._id}','modal-ventas')">Eliminar</button>
        </td>
      </tr>`;
    }).join('') : '<tr><td colspan="6"><div class="empty-state">Sin ventas registradas</div></td></tr>';
  } catch (e) {
    console.error('Error renderizando ventas:', e);
  }
}

async function saveProducto() {
  const nombre = val('p-nombre'), categoria = val('p-categoria'), precio = val('p-precio'), stock = val('p-stock');
  if (!nombre || !precio) { alert('Nombre y precio son obligatorios'); return; }
  try {
    await DB.insert('productos', { nombre, categoria, precio: parseFloat(precio), stock: parseInt(stock) || 0 });
    toggleForm('form-producto');
    await renderProductos();
  } catch (e) {
    alert('Error al guardar producto: ' + e.message);
  }
}
async function saveProveedor() {
  const nombre = val('pv-nombre'), telefono = val('pv-tel'), correo = val('pv-email');
  if (!nombre) { alert('El nombre es obligatorio'); return; }
  try {
    await DB.insert('proveedores', { nombre, telefono, correo });
    toggleForm('form-proveedor');
    await renderProveedores();
  } catch (e) {
    alert('Error al guardar proveedor: ' + e.message);
  }
}
async function saveInventario() {
  const id_producto = val('inv-idprod'), stock_actual = val('inv-actual'), stock_minimo = val('inv-minimo');
  if (!id_producto) { alert('ID de producto es obligatorio'); return; }
  try {
    await DB.insert('inventario', { id_producto, stock_actual: parseInt(stock_actual) || 0, stock_minimo: parseInt(stock_minimo) || 0 });
    toggleForm('form-inventario');
    await renderInventario();
  } catch (e) {
    alert('Error al guardar inventario: ' + e.message);
  }
}
async function saveMovimiento() {
  const fecha_movimiento = val('mv-fecha'), tipo = val('mv-tipo'), cantidad = val('mv-cantidad'), id_producto = val('mv-idprod');
  if (!fecha_movimiento || !cantidad || !id_producto) { alert('Todos los campos son obligatorios'); return; }
  try {
    await DB.insert('movimientos', { fecha_movimiento, tipo, cantidad: parseInt(cantidad), id_producto });
    toggleForm('form-movimiento');
    await renderMovimientos();
  } catch (e) {
    alert('Error al guardar movimiento: ' + e.message);
  }
}
async function saveVenta() {
  const fecha = val('vt-fecha'), total = val('vt-total'), id_usuario = val('vt-idusr') || (currentUser?._id ?? '—');
  const id_producto = val('vt-idprod'), cantidad = val('vt-cantidad');
  if (!fecha || !total) { alert('Fecha y total son obligatorios'); return; }
  try {
    await DB.insert('ventas', { 
      fecha, 
      total: parseFloat(total), 
      id_usuario,
      id_producto: id_producto || null,
      cantidad: cantidad ? parseInt(cantidad) : null
    });
    toggleForm('form-venta');
    document.getElementById('vt-idprod').value = '';
    document.getElementById('vt-cantidad').value = '';
    await renderVentas();
  } catch (e) {
    alert('Error al guardar venta: ' + e.message);
  }
}

async function saveCompra() {
  const fecha = val('cp-fecha'), id_producto = val('cp-idprod'), cantidad = val('cp-cantidad'), precio = val('cp-precio');
  if (!fecha || !id_producto || !cantidad) { alert('Completa todos los campos obligatorios'); return; }
  try {
    await apiFetch('/compras', 'POST', {
      fecha_compra: fecha,
      id_producto,
      cantidad: parseInt(cantidad),
      precio_unitario: parseFloat(precio) || 0,
      id_proveedor: val('cp-idprov') || null
    });
    toggleForm('form-compra');
    document.getElementById('cp-fecha').value = '';
    document.getElementById('cp-idprod').value = '';
    document.getElementById('cp-cantidad').value = '';
    document.getElementById('cp-precio').value = '';
    document.getElementById('cp-idprov').value = '';
    await renderCompras();
  } catch (e) {
    alert('Error al guardar compra: ' + e.message);
  }
}

async function renderCompras() {
  try {
    const rows = await apiFetch('/compras');
    document.getElementById('tbody-compras').innerHTML = rows.length ? rows.map(r => `
      <tr>
        <td><code>CP-${r._id}</code></td><td>${r.fecha_compra.slice(0, 10)}</td>
        <td><code>PRD-${r.id_producto}</code></td><td>${r.cantidad}</td>
        <td>$${parseFloat(r.precio_unitario).toFixed(2)}</td>
        <td>$${parseFloat(r.total).toFixed(2)}</td>
        <td><code>${r.id_proveedor || 'N/A'}</code></td>
      </tr>`).join('') : '<tr><td colspan="7"><div class="empty-state">Sin compras registradas</div></td></tr>';
  } catch (e) {
    console.error('Error renderizando compras:', e);
  }
}

async function anularVenta(ventaId) {
  if (!confirm('¿Está seguro de anular esta venta?')) return;
  try {
    await apiFetch('/ventas/' + ventaId + '/anular', 'POST', {});
    alert('Venta anulada y stock repuesto');
    await renderVentas();
  } catch (e) {
    alert('Error al anular venta: ' + e.message);
  }
}

async function loadReporteMasVendidos() {
  try {
    const datos = await apiFetch('/reportes/productos-vendidos');
    document.getElementById('tabla-reporte').style.display = 'table';
    document.getElementById('reporte-titulo').textContent = '📈 Productos Más Vendidos';
    document.getElementById('thead-reporte').innerHTML = '<tr><th>Producto</th><th>Vendidos</th><th>Transacciones</th><th>Precio Unit.</th><th>Ingreso Estimado</th></tr>';
    document.getElementById('tbody-reporte').innerHTML = datos.map(d => `
      <tr>
        <td>${d.nombre_producto}</td>
        <td>${d.total_vendido} unidades</td>
        <td>${d.cantidad_movimientos}</td>
        <td>$${parseFloat(d.precio).toFixed(2)}</td>
        <td>$${(d.total_vendido * d.precio).toFixed(2)}</td>
      </tr>`).join('');
  } catch (e) {
    alert('Error al cargar reporte: ' + e.message);
  }
}

async function loadReporteInventario() {
  try {
    const datos = await apiFetch('/reportes/inventario');
    document.getElementById('tabla-reporte').style.display = 'table';
    document.getElementById('reporte-titulo').textContent = '📦 Resumen de Inventario';
    document.getElementById('thead-reporte').innerHTML = '<tr><th>Producto</th><th>Stock</th><th>Precio Unit.</th><th>Valor Total</th></tr>';
    document.getElementById('tbody-reporte').innerHTML = datos.map(d => `
      <tr>
        <td>${d.nombre}</td>
        <td>${d.stock} unidades</td>
        <td>$${parseFloat(d.precio).toFixed(2)}</td>
        <td>$${parseFloat(d.valor_total).toFixed(2)}</td>
      </tr>`).join('');
  } catch (e) {
    alert('Error al cargar reporte: ' + e.message);
  }
}

async function deleteRow(col, id, modal) {
  if (!confirm('¿Eliminar este registro?')) return;
  try {
    await DB.delete(col, id);
    refreshTable(modal);
  } catch (e) {
    alert('Error al eliminar: ' + e.message);
  }
}

function val(id) { return document.getElementById(id)?.value?.trim() || ''; }
function showMsg(el, text, type) { el.textContent = text; el.className = 'auth-msg ' + type; }

(function init() {
  const sess = loadSession();
  if (sess) { currentUser = sess; enterApp(); }
  const now = new Date().toISOString().slice(0, 16);
  ['mv-fecha', 'vt-fecha'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = now;
  });
})();