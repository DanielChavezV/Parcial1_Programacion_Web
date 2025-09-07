
    let datosNorm = [];

    function mostrarTablaNormalizados(datos, id) {
      let html = "<tr><th>#</th><th>X norm</th><th>Y norm</th></tr>";
      datos.slice(0, 50).forEach((row, i) => {
        html += `<tr><td>${i}</td><td>${row[0].toFixed(4)}</td><td>${row[1].toFixed(4)}</td></tr>`;
      });
      if(datos.length > 50) html += `<tr><td colspan="3" style="text-align:center;">Mostrando solo los primeros 50 registros...</td></tr>`;
      document.getElementById(id).innerHTML = html;
    }

    function mostrarTablaBinning(bins, id) {
      let html = "<tr><th>Xa</th><th>Xb</th><th>X centro</th><th>Y promedio</th></tr>";
      bins.forEach(r => {
        html += `<tr><td>${r.xa.toFixed(2)}</td><td>${r.xb.toFixed(2)}</td><td>${r.xc.toFixed(3)}</td><td>${r.yProm.toFixed(4)}</td></tr>`;
      });
      document.getElementById(id).innerHTML = html;
    }

    function calcularBinning(datos, binSize) {
      let bins = [];
      for (let b = 0; b < 1; b += binSize) {
        let xa = b, xb = b + binSize;
        let yVals = datos.filter(r => r[0] >= xa && r[0] < xb).map(r => r[1]);
        if (yVals.length > 0) {
          let yProm = yVals.reduce((a, b) => a + b, 0) / yVals.length;
          bins.push({xa, xb, xc: (xa+xb)/2, yProm: yProm});
        }
      }
      return bins;
    }

    // Gráficos
    let gNorm = null, gB01 = null, gB005 = null, gComb = null;
    function graficarYNormalizado(datos) {
      if(gNorm) gNorm.destroy();
      let ctx = document.getElementById('grafico-normalizado').getContext('2d');
      gNorm = new Chart(ctx, {
        type: 'line',
        data: {
          labels: datos.map(r => r[0]),
          datasets: [{
            label: 'Y normalizado',
            data: datos.map(r => r[1]),
            borderColor: '#1976d2',
            backgroundColor: '#1976d233',
            pointRadius: 1.5,
            fill: true,
            tension: 0.25
          }]
        },
        options: { responsive: false, plugins: { legend: { display: false } } }
      });
    }
    function graficarBinning(bins, id, label, color, ref) {
      if(ref[0]) ref[0].destroy();
      let ctx = document.getElementById(id).getContext('2d');
      ref[0] = new Chart(ctx, {
        type: 'line',
        data: {
          labels: bins.map(r => r.xc),
          datasets: [{
            label: label,
            data: bins.map(r => r.yProm),
            borderColor: color,
            backgroundColor: color+'33',
            pointRadius: 3,
            fill: true,
            tension: 0.3
          }]
        },
        options: { responsive: false, plugins: { legend: { display: false } } }
      });
    }
    function graficarCombinado(datos, bins01, bins005) {
      if(gComb) gComb.destroy();
      let ctx = document.getElementById('grafico-combinado').getContext('2d');
      gComb = new Chart(ctx, {
        type: 'line',
        data: {
          labels: datos.map(r => r[0]),
          datasets: [
            {
              label: 'Y normalizado',
              data: datos.map(r => r[1]),
              borderColor: '#1976d2',
              backgroundColor: '#1976d233',
              pointRadius: 1.5,
              fill: false,
              tension: 0.25
            },
            {
              label: 'Y binning 0.1',
              data: bins01.map(r => r.yProm),
              borderColor: '#e53935',
              backgroundColor: '#e5393533',
              pointRadius: 4,
              fill: false,
              showLine: true,
              spanGaps: true,
              parsing: false,
              order: 1,
              tension: 0.3,
              segment: { borderDash: [6, 4] }
            },
            {
              label: 'Y binning 0.05',
              data: bins005.map(r => r.yProm),
              borderColor: '#43a047',
              backgroundColor: '#43a04733',
              pointRadius: 3,
              fill: false,
              showLine: true,
              spanGaps: true,
              parsing: false,
              order: 2,
              tension: 0.3,
              segment: { borderDash: [2, 2] }
            }
          ]
        },
        options: {
          responsive: false,
          plugins: { legend: { display: true } }
        }
      });
    }

    // Procesar archivo
    document.getElementById('archivo').addEventListener('change', function(e) {
      const file = e.target.files[0];
      if (!file) return;
      const ext = file.name.split('.').pop().toLowerCase();
      if (ext === 'csv') {
        Papa.parse(file, {
          complete: function(results) {
            procesarDatos(results.data);
          }
        });
      } else if (ext === 'xlsx' || ext === 'xls') {
        const reader = new FileReader();
        reader.onload = function(e) {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, {type: 'array'});
          const sheet = workbook.Sheets[workbook.SheetNames[0]];
          const json = XLSX.utils.sheet_to_json(sheet, {header:1});
          procesarDatos(json);
        };
        reader.readAsArrayBuffer(file);
      } else {
        alert('Formato no soportado');
      }
    });

    function procesarDatos(data) {
      // Buscar encabezados de X normalizado y Y normalizado
      let idxX = -1, idxY = -1;
      for (let i = 0; i < data.length; i++) {
        for (let j = 0; j < data[i].length; j++) {
          if (typeof data[i][j] === 'string') {
            if (data[i][j].toLowerCase().includes('x normalizado')) idxX = j;
            if (data[i][j].toLowerCase().includes('y normalizado')) idxY = j;
          }
        }
        if (idxX !== -1 && idxY !== -1) { data = data.slice(i+1); break; }
      }
      if (idxX === -1 || idxY === -1) { alert('No se encontraron columnas X normalizado/Y normalizado'); return; }
      // Extraer datos
      datosNorm = [];
      for (let i = 0; i < data.length; i++) {
        let x = parseFloat(data[i][idxX]);
        let y = parseFloat(data[i][idxY]);
        if (!isNaN(x) && !isNaN(y)) datosNorm.push([x, y]);
      }
      // Mostrar tablas y gráficos
      mostrarTablaNormalizados(datosNorm, "tabla-normalizados");
      let bins01 = calcularBinning(datosNorm, 0.1);
      let bins005 = calcularBinning(datosNorm, 0.05);
      mostrarTablaBinning(bins01, "tabla-binning01");
      mostrarTablaBinning(bins005, "tabla-binning005");
      graficarYNormalizado(datosNorm);
      graficarBinning(bins01, 'grafico-binning01', 'Y binning 0.1', '#e53935', [gB01]);
      graficarBinning(bins005, 'grafico-binning005', 'Y binning 0.05', '#43a047', [gB005]);
      graficarCombinado(datosNorm, bins01, bins005);
    }
