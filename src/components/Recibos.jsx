import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import logoRubal from '../assets/logo_rubal.png';

function Recibos() {
    const [recibos, setRecibos] = useState([]);
    const [clientes, setClientes] = useState([]);
    const [presupuestos, setPresupuestos] = useState([]);
    const [vista, setVista] = useState('listado');
    const [busqueda, setBusqueda] = useState('');
    const [busquedaPresu, setBusquedaPresu] = useState('');
    const [mostrarSugerencias, setMostrarSugerencias] = useState(false);

    const [formData, setFormData] = useState({
        id: null,
        id_presupuesto: '',
        id_cliente: '',
        fecha_recibo: new Date().toISOString().split('T')[0],
        importe: '',
        forma_pago: 'Efectivo',
        nota: '',
        descuento: 0
    });

    const [reciboFicha, setReciboFicha] = useState(null);
    const [modalFichaVisible, setModalFichaVisible] = useState(false);

    // FUNCIÓN PARA FORMATEAR DINERO (Puntos de miles y comas decimales)
    const formatDinero = (num) => {
        return new Intl.NumberFormat('es-AR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(Number(num || 0));
    };

    const abrirFicha = (r) => {
        setReciboFicha(r);
        setModalFichaVisible(true);
    };

    const s = {
        card: { background: '#fff', padding: '25px', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' },
        input: { padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', width: '100%', boxSizing: 'border-box', outline: 'none' },
        label: { fontWeight: 'bold', display: 'block', marginBottom: '5px', fontSize: '0.9rem', color: '#1e293b' },
        th: { padding: '12px', textAlign: 'left', color: '#64748b', fontSize: '0.8rem', textTransform: 'uppercase' },
        td: { padding: '12px', borderBottom: '1px solid #f1f5f9' },
        btnPr: { background: '#dc2626', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' },
        btnSec: { background: '#64748b', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer' }
    };

    useEffect(() => { cargarDatos(); }, []);

    const cargarDatos = async () => {
        const [recs, clis, presus] = await Promise.all([
            supabase.from('bd_recibos').select('*, bd_clientes(*)').order('id', { ascending: false }),
            supabase.from('bd_clientes').select('*').order('nombre'),
            // Traemos todos los presupuestos para que los recibos viejos puedan buscar sus montos históricos
            supabase.from('bd_presupuestos').select('*, bd_clientes(*)').order('id', { ascending: false })
        ]);
        setRecibos(recs.data || []);
        setClientes(clis.data || []);
        setPresupuestos(presus.data || []);
    };

    const handleSeleccionarPresupuesto = (p) => {
        setFormData(prev => ({ ...prev, id_presupuesto: p.id, id_cliente: p.id_cliente }));
        setBusquedaPresu(`N° ${p.id} - ${p.bd_clientes?.nombre} ${p.bd_clientes?.apellido}`);
        setMostrarSugerencias(false);
    };

    {/*
    const handleGuardar = async () => {
        if (!formData.id_cliente || !formData.importe) return alert("⚠️ Por favor, complete el Importe y seleccione un Presupuesto.");

        // 1. Preparamos el objeto limpio para la base de datos
        const dataToSave = {
            id_presupuesto: formData.id_presupuesto || null,
            id_cliente: formData.id_cliente,
            fecha_recibo: formData.fecha_recibo,
            importe: Number(formData.importe),
            forma_pago: formData.forma_pago,
            nota: formData.nota || '',
            descuento: formData.descuento ? Number(formData.descuento) : 0
        };

        try {
            if (formData.id) {
                const { error } = await supabase
                    .from('bd_recibos')
                    .update(dataToSave)
                    .eq('id', formData.id);

                if (error) throw error;
                alert("✅ Recibo actualizado correctamente.");
            } else {
                const { error } = await supabase
                    .from('bd_recibos')
                    .insert([dataToSave]);

                if (error) throw error;
                alert("✅ Recibo guardado correctamente.");
            }

            setVista('listado');
            cargarDatos();
        } catch (error) {
            console.error("Error de Supabase:", error);
            alert("Hubo un error al guardar: " + error.message);
        }
    };
*/}
const handleGuardar = async () => {
        if (!formData.id_cliente || !formData.importe) return alert("⚠️ Por favor, complete el Importe y seleccione un Presupuesto.");

        // 1. Preparamos el objeto limpio para la base de datos
        const dataToSave = {
            id_presupuesto: formData.id_presupuesto || null,
            id_cliente: formData.id_cliente,
            fecha_recibo: formData.fecha_recibo,
            importe: Number(formData.importe),
            forma_pago: formData.forma_pago,
            nota: formData.nota || '',
            descuento: formData.descuento ? Number(formData.descuento) : 0
        };

        try {
if (formData.id) {
                // MODO EDICIÓN: Solo actualizamos el recibo
                const { error } = await supabase
                    .from('bd_recibos')
                    .update(dataToSave)
                    .eq('id', formData.id);

                if (error) throw error;
                
                // 🌟 NUEVO: Validamos si existe en caja para avisarle al usuario
                const { data: cajaVinculada } = await supabase
                    .from('bd_caja_ingresos')
                    .select('id')
                    .eq('recibo', formData.id)
                    .limit(1);

                if (cajaVinculada && cajaVinculada.length > 0) {
                    alert("✅ Recibo actualizado correctamente.\n\n⚠️ ATENCIÓN: Este recibo ya había generado un ingreso en la Caja. Recuerde ir al módulo de Caja para modificar el monto o los detalles manualmente si es necesario.");
                } else {
                    alert("✅ Recibo actualizado correctamente.");
                }

            } else {
                // MODO CREACIÓN NUEVA
                // 🌟 Agregamos .select().single() para que Supabase nos devuelva el ID del recibo recién creado
                const { data: reciboCreado, error } = await supabase
                    .from('bd_recibos')
                    .insert([dataToSave])
                    .select()
                    .single();

                if (error) throw error;
                
                // 🌟 AUTOMATIZACIÓN DE CAJA
                const confirmarCaja = window.confirm("✅ Recibo guardado con éxito.\n\n¿Desea registrar este cobro automáticamente como un ingreso en la Caja?");
                
                if (confirmarCaja) {
                    // Mapeo automático de la forma de pago a la cuenta destino
                    let cuentaDestinoCaja = "Efectivo";
                    if (formData.forma_pago === "Transferencia") cuentaDestinoCaja = "Cuenta";
                    else if (formData.forma_pago === "Cheque") cuentaDestinoCaja = "Cheque";
                    
                    // Preparamos los datos para la caja
                    const cajaInsertData = {
                        fecha: formData.fecha_recibo,
                        cliente: getNombreCliente(formData.id_cliente), // Tu función ya busca el Nombre y Apellido
                        detalle: `Cobro Recibo N° ${reciboCreado.id} / Presupuesto N° ${formData.id_presupuesto || 'S/N'}`, 
                        categoria: 'Motor', // Fijo como me pediste
                        importe: Number(formData.importe),
                        moneda: 'PESO', // Fijo como me pediste
                        cuenta_destino: cuentaDestinoCaja,
                        recibo: reciboCreado.id,
                        presupuesto: formData.id_presupuesto || null,
                        aclaracion: 'Generado automáticamente a partir de un recibo',
                        id_cliente: formData.id_cliente // Guardamos el ID por las dudas para uso futuro
                    };

                    const { error: errorCaja } = await supabase
                        .from('bd_caja_ingresos')
                        .insert([cajaInsertData]);

                    if (errorCaja) {
                        alert("⚠️ El recibo se creó, pero falló la carga automática en caja: " + errorCaja.message);
                    } else {
                        alert("✅ Ingreso en caja generado automáticamente con éxito.");
                    }
                }
            }

            setVista('listado');
            cargarDatos();
        } catch (error) {
            console.error("Error de Supabase:", error);
            alert("Hubo un error al guardar: " + error.message);
        }
    };
    const getNombreCliente = (id) => {
        const c = clientes.find(cli => String(cli.id) === String(id));
        return c ? `${c.nombre} ${c.apellido}` : '';
    };

    const getMontoPresupuesto = (id) => {
        const p = presupuestos.find(pres => String(pres.id) === String(id));
        return p ? formatDinero(p.total_presupuesto_con_iva) : '0,00';
    };

    const eliminarRecibo = async (r) => {
        // 1. Buscamos si existe un movimiento en caja vinculado a este recibo
        const { data: cajaVinculada } = await supabase
            .from('bd_caja_ingresos')
            .select('id')
            .eq('recibo', r.id)
            .limit(1);

        // 2. Armamos el mensaje base
        let mensaje = `⚠️ ¿Seguro que desea eliminar el Recibo N° ${r.id}? Esta acción no se puede deshacer.`;

        // 3. Si encontramos algo en la caja, le sumamos la advertencia crítica
        if (cajaVinculada && cajaVinculada.length > 0) {
            mensaje += `\n\n🚨 IMPORTANTE: Este recibo ya fue ingresado a la Caja. Si lo elimina aquí, deberá ir manualmente al módulo de Caja y eliminar el ingreso de dinero correspondiente.`;
        }

        // 4. Mostramos la confirmación al usuario
        if (window.confirm(mensaje)) {
            const { error } = await supabase.from('bd_recibos').delete().eq('id', r.id);
            if (error) {
                alert("Error al eliminar: " + error.message);
            } else {
                cargarDatos(); // Recargamos la tabla
            }
        }
    };

    const imprimirRecibo = (r) => {
        const nombreCliente = `${r.bd_clientes?.nombre || ''} ${r.bd_clientes?.apellido || ''}`;
        const fecha = new Date(r.fecha_recibo).toLocaleDateString('es-AR', { timeZone: 'UTC' }).replace(/\//g, '-');
        const tituloArchivo = `Recibo N° ${r.id} - ${nombreCliente} - ${fecha}`;

        const ventana = window.open('', '_blank');

        ventana.document.write(`
            <html>
                <head>
                    <title>${tituloArchivo}</title>
                    <style>
                        body { 
                            font-family: sans-serif; 
                            padding: 20px; 
                            color: #333; 
                            background-color: #ffffff !important; 
                        }
                        .recibo-container { 
                            border: 2px solid #333; 
                            padding: 40px; 
                            max-width: 600px; 
                            margin: auto; 
                            border-radius: 8px;
                            background-color: #ffffff;
                        }
                        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #dc2626; padding-bottom: 15px; margin-bottom: 30px; }
                        .logo { width: 100px; }
                        .texto-principal { font-size: 1.1rem; line-height: 1.8; text-align: justify; }
                    </style>
                </head>
                <body>
                    <div class="recibo-container">
                        <div class="header">
                            <img src="${logoRubal}" class="logo" alt="Logo" />
                            <h2 style="margin: 0; color: #dc2626;">RECIBO N° ${r.id}</h2>
                        </div>
                        
                        <div class="texto-principal">
                            <p>El día <b>${new Date(r.fecha_recibo).toLocaleDateString('es-AR', { timeZone: 'UTC' })}</b>, recibí de <b>${nombreCliente}</b> el importe de 
                            <b>$${formatDinero(r.importe)}</b> mediante <b>${r.forma_pago}</b>, 
                            en concepto de pago del Presupuesto N° <b>${r.id_presupuesto || 'S/N'}</b>.</p>
                            
                            ${r.nota ? `<p style="font-size: 0.9rem; color: #555;"><i>Observaciones: ${r.nota}</i></p>` : ''}
                        </div>
                    </div>
                    <script>
                        setTimeout(() => {
                            window.print();
                            window.close();
                        }, 500);
                    </script>
                </body>
            </html>
        `);
        ventana.document.close();
    };

    return (
        <div style={{ padding: '20px', maxWidth: '1100px', margin: '0 auto' }}>
            <div style={s.card}>
                {vista === 'listado' ? (
                    <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', alignItems: 'center' }}>
                            <h2 style={{ margin: 0 }}>🧾 Recibos</h2>
                            <input placeholder="🔍 Buscar por N° Recibo o Cliente..." style={{ ...s.input, width: '320px' }} value={busqueda} onChange={e => setBusqueda(e.target.value)} />
                            <button style={s.btnPr} onClick={() => {
                                setFormData({ id: null, id_presupuesto: '', id_cliente: '', fecha_recibo: new Date().toISOString().split('T')[0], importe: '', forma_pago: 'Efectivo', nota: '', descuento: 0 });
                                setBusquedaPresu('');
                                setMostrarSugerencias(false);
                                setVista('crear');
                            }}>+ Nuevo Recibo</button>
                        </div>

                        <div style={{
                            display: 'flex',
                            justifyContent: 'flex-end',
                            marginBottom: '10px'
                        }}>
                            <div style={{
                                backgroundColor: '#e8f5e9',
                                color: '#2e7d32',
                                padding: '6px 16px',
                                borderRadius: '20px',
                                fontSize: '0.9rem',
                                fontWeight: 'bold',
                                border: '1px solid #c8e6c9',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}>
                                <span>#️⃣</span>
                                Total de recibos: {recibos.length}
                            </div>
                        </div>

                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '2px solid #f1f5f9' }}>
                                    <th style={s.th}>Nro Recibo</th><th style={s.th}>Fecha</th><th style={s.th}>Cliente</th><th style={s.th}>Importe</th><th style={s.th}>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recibos.filter(r => String(r.id).includes(busqueda) || `${r.bd_clientes?.nombre} ${r.bd_clientes?.apellido}`.toLowerCase().includes(busqueda.toLowerCase())).map(r => (
                                    <tr key={r.id}>
                                        <td style={s.td}>#{r.id}</td>
                                        <td style={s.td}>{new Date(r.fecha_recibo).toLocaleDateString('es-AR', { timeZone: 'UTC' })}</td>
                                        <td style={{ ...s.td, fontWeight: 'bold' }}>
                                            {r.bd_clientes?.nombre} {r.bd_clientes?.apellido}
                                        </td>
                                        <td style={s.td}>${formatDinero(r.importe)}</td>
                                        <td style={s.td}>
                                            <div style={{ display: 'flex', gap: '12px', fontSize: '1.2rem' }}>
                                                <span
                                                    style={{ cursor: 'pointer' }}
                                                    title="Imprimir Recibo"
                                                    onClick={() => imprimirRecibo(r)}
                                                >
                                                    🖨️
                                                </span>
                                                <span style={{ cursor: 'pointer' }} title="Editar" onClick={() => {
                                                    setFormData({
                                                        ...r,
                                                        importe: r.importe || '',
                                                        descuento: r.descuento || 0,
                                                        nota: r.nota || ''
                                                    });
                                                    const p = presupuestos.find(pres => pres.id === r.id_presupuesto);
                                                    setBusquedaPresu(p ? `N° ${p.id} - ${p.bd_clientes?.nombre} ${p.bd_clientes?.apellido}` : '');
                                                    setMostrarSugerencias(false);
                                                    setVista('editar');
                                                }}>✏️</span>
<span 
    style={{ cursor: 'pointer', color: '#dc2626' }} 
    title="Eliminar" 
    onClick={() => eliminarRecibo(r)}
>
    🗑️
</span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </>
                ) : (
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '25px', borderBottom: '2px solid #e2e8f0', paddingBottom: '10px' }}>
                            <h2 style={{ margin: 0 }}>{formData.id ? `✏️ Editar Recibo #${formData.id}` : '✨ Creación de Recibo'}</h2>
                            <button style={s.btnSec} onClick={() => setVista('listado')}>← Cancelar y Volver</button>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>

                            {/* BUSCADOR INTELIGENTE CON DESVINCULADOR */}
                            <div>
                                <label style={s.label}>Presupuesto Aprobado</label>
                                {formData.id_presupuesto ? (
                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <input style={{ ...s.input, background: '#f8fafc', fontWeight: 'bold', border: '1px solid #cbd5e1' }} value={busquedaPresu} disabled />
                                        {!formData.id && (
                                            <button
                                                type="button"
                                                style={{ ...s.btnPr, background: '#475569', whiteSpace: 'nowrap' }}
                                                onClick={() => {
                                                    setFormData(prev => ({ ...prev, id_presupuesto: '', id_cliente: '' }));
                                                    setBusquedaPresu('');
                                                }}
                                            >
                                                ❌ Cambiar
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <div style={{ position: 'relative' }}>
                                        <input
                                            style={s.input}
                                            value={busquedaPresu || ''}
                                            onFocus={() => setMostrarSugerencias(true)}
                                            onChange={e => { setBusquedaPresu(e.target.value); setMostrarSugerencias(true); }}
                                            placeholder="Buscar por Nro o Apellido del cliente..."
                                        />
                                        {mostrarSugerencias && busquedaPresu && (
                                            <ul style={{ position: 'absolute', width: '100%', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', zIndex: 10, listStyle: 'none', padding: 0, maxHeight: '180px', overflowY: 'auto', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                                                {presupuestos
                                                    .filter(p => p.estado === 'APROBADO')
                                                    .filter(p => String(p.id).includes(busquedaPresu) || `${p.bd_clientes?.nombre} ${p.bd_clientes?.apellido}`.toLowerCase().includes(busquedaPresu.toLowerCase()))
                                                    .map(p => (
                                                        <li key={p.id} style={{ padding: '10px 15px', cursor: 'pointer', borderBottom: '1px solid #f1f5f9' }}
                                                            onClick={() => handleSeleccionarPresupuesto(p)}>
                                                            N° {p.id} - {p.bd_clientes?.nombre} {p.bd_clientes?.apellido}
                                                        </li>
                                                    ))
                                                }
                                            </ul>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* CLIENTE AUTOCOMPLETADO */}
                            <div>
                                <label style={s.label}>Cliente</label>
                                <input style={{ ...s.input, background: '#f1f5f9' }} value={getNombreCliente(formData.id_cliente) || ''} placeholder="Se autocompleta al elegir el presupuesto..." disabled />
                            </div>

                            {/* IMPORTE PAGADO CON CARTEL AYUDA */}
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '5px' }}>
                                    <label style={{ ...s.label, marginBottom: 0 }}>Importe Pagado ($) *</label>
                                    <span style={{ fontSize: '0.8rem', color: '#64748b', fontStyle: 'italic' }}>
                                        * Ingresar sin puntos (Ej: 15000.50)
                                    </span>
                                </div>
                                <input
                                    type="number"
                                    step="any" /* Permite cargar decimales correctamente */
                                    style={s.input}
                                    value={formData.importe ?? ''}
                                    onChange={e => setFormData({ ...formData, importe: e.target.value })}
                                    placeholder="0.00"
                                />
                            </div>

                            {/* FORMA DE PAGO */}
                            <div>
                                <label style={s.label}>Forma de Pago *</label>
                                <select style={s.input} value={formData.forma_pago || 'Efectivo'} onChange={e => setFormData({ ...formData, forma_pago: e.target.value })}>
                                    <option value="Efectivo">Efectivo</option>
                                    <option value="Transferencia">Transferencia</option>
                                    <option value="Cheque">Cheque</option>
                                    <option value="Ajuste">Ajuste</option>
                                </select>
                            </div>

                            {/* FECHA DEL RECIBO */}
                            <div>
                                <label style={s.label}>Fecha del Recibo</label>
                                <input type="date" style={s.input} value={formData.fecha_recibo || ''} onChange={e => setFormData({ ...formData, fecha_recibo: e.target.value })} />
                            </div>

                            {/* CAMPO CONDICIONAL DE DESCUENTO HISTÓRICO FORMATEADO */}
                            {formData.id && Number(formData.descuento) > 0 && (
                                <div>
                                    <label style={s.label}>Descuento / Ajuste Aplicado ($) [Histórico]</label>
                                    <input
                                        type="text" /* Pasamos a text para poder mostrar el formato */
                                        style={{ ...s.input, background: '#fef2f2', border: '1px solid #fee2e2', color: '#991b1b', fontWeight: 'bold' }}
                                        value={`$ ${formatDinero(formData.descuento)}`}
                                        disabled
                                    />
                                </div>
                            )}

                            {/* NOTA / OBSERVACIONES */}
                            <div style={{ gridColumn: 'span 2' }}>
                                <label style={s.label}>Nota / Observaciones extras (Opcional)</label>
                                <textarea
                                    style={{ ...s.input, height: '60px', resize: 'vertical' }}
                                    value={formData.nota || ''}
                                    onChange={e => setFormData({ ...formData, nota: e.target.value })}
                                    placeholder="Detalles sobre el pago, banco del cheque, nro de transferencia, etc..."
                                />
                            </div>
                        </div>

                        {/* TEXTO INFORMATIVO DINÁMICO FORMATEADO */}
                        <div style={{ marginTop: '25px', padding: '20px', background: '#f8fafc', borderRadius: '8px', border: '1px dashed #94a3b8' }}>
                            <p style={{ margin: 0, fontStyle: 'italic', color: '#334155', fontSize: '1.05rem', lineHeight: '1.5' }}>
                                El día <b>{formData.fecha_recibo ? new Date(formData.fecha_recibo).toLocaleDateString('es-AR', { timeZone: 'UTC' }) : '...'}</b> recibo de <b>{getNombreCliente(formData.id_cliente) || '...'}</b> el importe de <b>${formatDinero(formData.importe)}</b> mediante <b>{formData.forma_pago || '...'}</b> en concepto de pago del Presupuesto N° {formData.id_presupuesto || '...'}.

                                {formData.id_presupuesto && (
                                    <span style={{ display: 'block', marginTop: '10px', color: '#0f172a' }}>
                                        💰 <b>Total del presupuesto asociado de manera informativa: ${getMontoPresupuesto(formData.id_presupuesto)}</b>
                                    </span>
                                )}

                                {Number(formData.descuento) !== 0 && (
                                    <span style={{ display: 'block', marginTop: '5px', color: '#b45309', fontWeight: 'bold' }}>
                                        ⚠️ Nota de Historial: En este recibo se aplicaron descuentos por un valor de ${formatDinero(Math.abs(Number(formData.descuento)))}.
                                    </span>
                                )}
                            </p>
                        </div>

                        {/* BOTONERA INFERIOR */}
                        <div style={{ display: 'flex', gap: '15px', marginTop: '25px' }}>
                            <button style={{ ...s.btnSec, flex: 1, padding: '15px' }} onClick={() => setVista('listado')}>
                                ← Cancelar y Salir sin Grabar
                            </button>
                            <button style={{ ...s.btnPr, flex: 2, padding: '15px', fontSize: '1.1rem' }} onClick={handleGuardar}>
                                💾 Guardar Recibo
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Recibos;