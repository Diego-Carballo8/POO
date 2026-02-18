
const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const bcrypt  = require('bcrypt');
const cors    = require('cors');

const app  = express();
const PORT = 3000;

const MONGO_URI = 'mongodb://localhost:27017';
const DB_NAME   = 'abarrotes_la_esquina';

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));  
let db;
MongoClient.connect(MONGO_URI)
  .then(client => {
    db = client.db(DB_NAME);
    console.log(`✅ Conectado a MongoDB → "${DB_NAME}"`);
    app.listen(PORT, () => console.log(`🚀 http://localhost:${PORT}`));
  })
  .catch(err => { console.error('❌ Error MongoDB:', err.message); process.exit(1); });

const col = name => db.collection(name);

// ── USUARIOS
app.get('/api/usuarios', async (req, res) => {
  try { res.json(await col('usuarios').find({}, { projection: { password: 0 } }).toArray()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});
app.post('/api/usuarios/registro', async (req, res) => {
  try {
    const { nombre, rol, password } = req.body;
    if (!nombre || !rol || !password) return res.status(400).json({ error: 'Faltan campos' });
    if (await col('usuarios').findOne({ nombre })) return res.status(409).json({ error: 'Nombre ya registrado' });
    const hash = await bcrypt.hash(password, 10);
    const result = await col('usuarios').insertOne({ nombre, rol, password: hash });
    res.status(201).json({ _id: result.insertedId, nombre, rol });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.post('/api/usuarios/login', async (req, res) => {
  try {
    const { nombre, password } = req.body;
    const user = await col('usuarios').findOne({ nombre });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    if (!await bcrypt.compare(password, user.password)) return res.status(401).json({ error: 'Contraseña incorrecta' });
    res.json({ _id: user._id, nombre: user.nombre, rol: user.rol });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.delete('/api/usuarios/:id', async (req, res) => {
  try { await col('usuarios').deleteOne({ _id: new ObjectId(req.params.id) }); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ── PRODUCTOS ──
app.get('/api/productos', async (req, res) => {
  try { res.json(await col('productos').find().toArray()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});
app.post('/api/productos', async (req, res) => {
  try {
    const { nombre, categoria, precio, stock } = req.body;
    if (!nombre || precio == null) return res.status(400).json({ error: 'Nombre y precio obligatorios' });
    const result = await col('productos').insertOne({ nombre, categoria, precio: parseFloat(precio), stock: parseInt(stock) || 0 });
    res.status(201).json({ _id: result.insertedId, nombre, categoria, precio, stock });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.delete('/api/productos/:id', async (req, res) => {
  try { await col('productos').deleteOne({ _id: new ObjectId(req.params.id) }); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ── PROVEEDORES ──
app.get('/api/proveedores', async (req, res) => {
  try { res.json(await col('proveedores').find().toArray()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});
app.post('/api/proveedores', async (req, res) => {
  try {
    const { nombre, telefono, correo } = req.body;
    if (!nombre) return res.status(400).json({ error: 'Nombre obligatorio' });
    const result = await col('proveedores').insertOne({ nombre, telefono, correo });
    res.status(201).json({ _id: result.insertedId, nombre, telefono, correo });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.delete('/api/proveedores/:id', async (req, res) => {
  try { await col('proveedores').deleteOne({ _id: new ObjectId(req.params.id) }); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ── INVENTARIO ──
app.get('/api/inventario', async (req, res) => {
  try { res.json(await col('inventario').find().toArray()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});
app.post('/api/inventario', async (req, res) => {
  try {
    const { id_producto, stock_actual, stock_minimo } = req.body;
    if (!id_producto) return res.status(400).json({ error: 'ID producto obligatorio' });
    const result = await col('inventario').insertOne({ id_producto, stock_actual: parseInt(stock_actual) || 0, stock_minimo: parseInt(stock_minimo) || 0 });
    res.status(201).json({ _id: result.insertedId, id_producto, stock_actual, stock_minimo });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.delete('/api/inventario/:id', async (req, res) => {
  try { await col('inventario').deleteOne({ _id: new ObjectId(req.params.id) }); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ── MOVIMIENTOS ──
app.get('/api/movimientos', async (req, res) => {
  try { res.json(await col('movimientos').find().sort({ fecha_movimiento: -1 }).toArray()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});
app.post('/api/movimientos', async (req, res) => {
  try {
    const { fecha_movimiento, tipo, cantidad, id_producto } = req.body;
    if (!fecha_movimiento || !cantidad || !id_producto) return res.status(400).json({ error: 'Todos los campos obligatorios' });
    const result = await col('movimientos').insertOne({ fecha_movimiento, tipo, cantidad: parseInt(cantidad), id_producto });
    res.status(201).json({ _id: result.insertedId, fecha_movimiento, tipo, cantidad, id_producto });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.delete('/api/movimientos/:id', async (req, res) => {
  try { await col('movimientos').deleteOne({ _id: new ObjectId(req.params.id) }); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ── VENTAS ──
app.get('/api/ventas', async (req, res) => {
  try { res.json(await col('ventas').find().sort({ fecha: -1 }).toArray()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});
app.post('/api/ventas', async (req, res) => {
  try {
    const { fecha, total, id_usuario, id_producto, cantidad } = req.body;
    if (!fecha || total == null) return res.status(400).json({ error: 'Fecha y total obligatorios' });
    
    // Si hay producto, disminuir stock automáticamente
    if (id_producto && cantidad) {
      const prod = await col('productos').findOne({ _id: new ObjectId(id_producto) });
      if (!prod) return res.status(404).json({ error: 'Producto no encontrado' });
      if (prod.stock < cantidad) return res.status(400).json({ error: 'Stock insuficiente' });
      
      await col('productos').updateOne(
        { _id: new ObjectId(id_producto) },
        { $inc: { stock: -parseInt(cantidad) } }
      );
      
      // Registrar movimiento
      await col('movimientos').insertOne({
        fecha_movimiento: fecha,
        tipo: 'venta',
        cantidad: parseInt(cantidad),
        id_producto,
        descripcion: 'Venta de ' + cantidad + ' unidades'
      });
    }
    
    const result = await col('ventas').insertOne({ 
      fecha, 
      total: parseFloat(total), 
      id_usuario: id_usuario || 'sin-usuario',
      id_producto: id_producto || null,
      cantidad: cantidad ? parseInt(cantidad) : null,
      estado: 'completada'
    });
    res.status(201).json({ _id: result.insertedId, fecha, total, id_usuario, id_producto });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.delete('/api/ventas/:id', async (req, res) => {
  try { await col('ventas').deleteOne({ _id: new ObjectId(req.params.id) }); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ── COMPRAS (Incrementar Stock) ──
app.post('/api/compras', async (req, res) => {
  try {
    const { fecha_compra, id_producto, cantidad, precio_unitario, id_proveedor } = req.body;
    if (!id_producto || !cantidad) return res.status(400).json({ error: 'Producto y cantidad obligatorios' });
    
    const prod = await col('productos').findOne({ _id: new ObjectId(id_producto) });
    if (!prod) return res.status(404).json({ error: 'Producto no encontrado' });
    
    // Incrementar stock
    await col('productos').updateOne(
      { _id: new ObjectId(id_producto) },
      { $inc: { stock: parseInt(cantidad) } }
    );
    
    // Registrar movimiento
    await col('movimientos').insertOne({
      fecha_movimiento: fecha_compra || new Date().toISOString(),
      tipo: 'compra',
      cantidad: parseInt(cantidad),
      id_producto,
      descripcion: 'Compra de ' + cantidad + ' unidades'
    });
    
    // Registrar compra
    const result = await col('compras').insertOne({
      fecha_compra: fecha_compra || new Date().toISOString(),
      id_producto,
      cantidad: parseInt(cantidad),
      precio_unitario: parseFloat(precio_unitario) || 0,
      total: parseInt(cantidad) * (parseFloat(precio_unitario) || 0),
      id_proveedor: id_proveedor || null
    });
    
    res.status(201).json({ _id: result.insertedId, mensaje: 'Compra registrada y stock actualizado' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/compras', async (req, res) => {
  try { res.json(await col('compras').find().sort({ fecha_compra: -1 }).toArray()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ── ANULAR VENTA (Reponer Stock) ──
app.post('/api/ventas/:id/anular', async (req, res) => {
  try {
    const ventaId = new ObjectId(req.params.id);
    const venta = await col('ventas').findOne({ _id: ventaId });
    
    if (!venta) return res.status(404).json({ error: 'Venta no encontrada' });
    if (venta.estado === 'anulada') return res.status(400).json({ error: 'Venta ya fue anulada' });
    
    // Reponer stock
    if (venta.id_producto && venta.cantidad) {
      await col('productos').updateOne(
        { _id: new ObjectId(venta.id_producto) },
        { $inc: { stock: parseInt(venta.cantidad) } }
      );
      
      // Registrar movimiento
      await col('movimientos').insertOne({
        fecha_movimiento: new Date().toISOString(),
        tipo: 'devolucion',
        cantidad: venta.cantidad,
        id_producto: venta.id_producto,
        descripcion: 'Devolución por anulación de venta'
      });
    }
    
    // Marcar venta como anulada
    await col('ventas').updateOne(
      { _id: ventaId },
      { $set: { estado: 'anulada' } }
    );
    
    res.json({ ok: true, mensaje: 'Venta anulada y stock repuesto' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── REPORTE: Productos Más Vendidos ──
app.get('/api/reportes/productos-vendidos', async (req, res) => {
  try {
    const reporte = await col('movimientos').aggregate([
      { $match: { tipo: 'venta' } },
      { $group: { 
          _id: '$id_producto', 
          total_vendido: { $sum: '$cantidad' },
          cantidad_movimientos: { $sum: 1 }
        }
      },
      { $sort: { total_vendido: -1 } },
      { $limit: 10 }
    ]).toArray();
    
    // Agregar información del producto
    const resultadoConDetalles = await Promise.all(
      reporte.map(async (item) => {
        const prod = await col('productos').findOne({ _id: new ObjectId(item._id) });
        return {
          ...item,
          nombre_producto: prod?.nombre || 'Desconocido',
          precio: prod?.precio || 0
        };
      })
    );
    
    res.json(resultadoConDetalles);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── REPORTE: Resumen de Inventario ──
app.get('/api/reportes/inventario', async (req, res) => {
  try {
    const productos = await col('productos').find().toArray();
    const resumen = productos.map(p => ({
      _id: p._id,
      nombre: p.nombre,
      stock: p.stock,
      precio: p.precio,
      valor_total: (p.stock * p.precio).toFixed(2)
    }));
    res.json(resumen);
  } catch (e) { res.status(500).json({ error: e.message }); }
});