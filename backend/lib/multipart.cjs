function leerMultipart(buffer, tipoContenido) {
    const coincidencia = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(tipoContenido || '');
    if (!coincidencia) return null;

    const limite = Buffer.from(`--${coincidencia[1] ?? coincidencia[2]}`);
    const partes = [];
    let inicio = buffer.indexOf(limite);

    while (inicio !== -1) {
        const siguiente = buffer.indexOf(limite, inicio + limite.length);
        if (siguiente === -1) break;

        let parte = buffer.subarray(inicio + limite.length, siguiente);
        if (parte.subarray(0, 2).toString('latin1') === '\r\n') parte = parte.subarray(2);
        if (parte.subarray(parte.length - 2).toString('latin1') === '\r\n') parte = parte.subarray(0, parte.length - 2);

        const corte = parte.indexOf('\r\n\r\n');
        if (corte !== -1) {
            const cabeceras = parte.subarray(0, corte).toString('utf8');
            partes.push({
                nombre: /\bname="([^"]*)"/.exec(cabeceras)?.[1] ?? null,
                archivo: /\bfilename="([^"]*)"/.exec(cabeceras)?.[1] ?? null,
                contenido: parte.subarray(corte + 4),
            });
        }

        inicio = siguiente;
    }

    return partes;
}

module.exports = { leerMultipart };
