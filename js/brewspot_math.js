/* BREWSPOT — Aljabar Matriks Manual
 * Seluruh aritmetika inti ditulis dengan loop dan rumus JavaScript.
 * Node: const M = require('./brewspot_math.js');
 * Browser: <script src="brewspot_math.js"></script> lalu BrewspotMath.
 * Semua contoh data pada paket ini adalah SIMULASI.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BrewspotMath = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULT_EPS = 1e-10;

  // Validasi tidak mengubah null atau string kosong menjadi angka nol.
  function assertFiniteNumber(x, name = "nilai") {
    if (typeof x !== "number" || !Number.isFinite(x)) {
      throw new TypeError(`${name} harus berupa angka finite; diterima: ${String(x)}.`);
    }
  }

  function finiteResult(x, context = "perhitungan") {
    if (!Number.isFinite(x)) {
      throw new RangeError(`Hasil ${context} di luar jangkauan Number JavaScript.`);
    }
    return x;
  }

  function checkEpsilon(epsilon) {
    assertFiniteNumber(epsilon, "epsilon");
    if (epsilon <= 0 || epsilon >= 1) {
      throw new RangeError("epsilon harus lebih besar dari 0 dan lebih kecil dari 1.");
    }
    return epsilon;
  }

  function vectorLength(v, name = "v") {
    if (!Array.isArray(v) || v.length === 0) {
      throw new TypeError(`${name} harus berupa array vektor yang tidak kosong.`);
    }
    for (let i = 0; i < v.length; i++) {
      assertFiniteNumber(v[i], `${name}[${i}]`);
    }
    return v.length;
  }

  function matrixShape(A, name = "A") {
    if (!Array.isArray(A) || A.length === 0 ||
        !Array.isArray(A[0]) || A[0].length === 0) {
      throw new TypeError(`${name} harus berupa matriks 2D yang tidak kosong.`);
    }
    const rows = A.length;
    const cols = A[0].length;
    for (let i = 0; i < rows; i++) {
      if (!Array.isArray(A[i]) || A[i].length !== cols) {
        throw new RangeError(`Semua baris ${name} harus memiliki ${cols} kolom.`);
      }
      for (let j = 0; j < cols; j++) {
        assertFiniteNumber(A[i][j], `${name}[${i}][${j}]`);
      }
    }
    return { rows, cols };
  }

  function cloneMatrix(A) {
    return A.map(row => row.slice());
  }

  // 1. Penjumlahan: ukuran kedua matriks harus sama.
  function matrixAdd(A, B) {
    const a = matrixShape(A, "A");
    const b = matrixShape(B, "B");
    if (a.rows !== b.rows || a.cols !== b.cols) {
      throw new RangeError("Penjumlahan memerlukan ukuran matriks yang sama.");
    }
    const C = [];
    for (let i = 0; i < a.rows; i++) {
      C[i] = [];
      for (let j = 0; j < a.cols; j++) {
        C[i][j] = finiteResult(A[i][j] + B[i][j], "penjumlahan matriks");
      }
    }
    return C;
  }

  // 2. Perkalian: (m x k)(k x n) menghasilkan (m x n).
  function matrixMultiply(A, B) {
    const a = matrixShape(A, "A");
    const b = matrixShape(B, "B");
    if (a.cols !== b.rows) {
      throw new RangeError("Jumlah kolom A harus sama dengan jumlah baris B.");
    }
    const C = [];
    for (let i = 0; i < a.rows; i++) {
      C[i] = [];
      for (let j = 0; j < b.cols; j++) {
        let sum = 0;
        for (let k = 0; k < a.cols; k++) {
          sum = finiteResult(sum + A[i][k] * B[k][j], "perkalian matriks");
        }
        C[i][j] = sum;
      }
    }
    return C;
  }

  // 3. Transpose: baris menjadi kolom, tanpa mengubah nilai.
  function transpose(A) {
    const { rows, cols } = matrixShape(A);
    const T = [];
    for (let j = 0; j < cols; j++) {
      T[j] = [];
      for (let i = 0; i < rows; i++) T[j][i] = A[i][j];
    }
    return T;
  }

  // 4. Skalar nol diizinkan di sini; berbeda dengan scaleRow pada OBE.
  function scalarMultiply(A, scalar) {
    const { rows, cols } = matrixShape(A);
    assertFiniteNumber(scalar, "scalar");
    const C = [];
    for (let i = 0; i < rows; i++) {
      C[i] = [];
      for (let j = 0; j < cols; j++) {
        C[i][j] = finiteResult(scalar * A[i][j], "perkalian skalar");
      }
    }
    return C;
  }

  // 5. Determinan dengan rumus eksplisit, bukan library.
  function det2(A) {
    const { rows, cols } = matrixShape(A);
    if (rows !== 2 || cols !== 2) throw new RangeError("det2 memerlukan matriks 2 x 2.");
    return finiteResult(A[0][0] * A[1][1] - A[0][1] * A[1][0], "det2");
  }

  function det3(A) {
    const { rows, cols } = matrixShape(A);
    if (rows !== 3 || cols !== 3) throw new RangeError("det3 memerlukan matriks 3 x 3.");
    const [a, b, c] = A[0];
    const [d, e, f] = A[1];
    const [g, h, i] = A[2];
    return finiteResult(
      a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g),
      "det3"
    );
  }

  // 7. Dot product: satu hasil skalar dari dua vektor berdimensi sama.
  function dot(u, v) {
    const n = vectorLength(u, "u");
    if (vectorLength(v, "v") !== n) {
      throw new RangeError("Dot product memerlukan panjang vektor yang sama.");
    }
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum = finiteResult(sum + u[i] * v[i], "dot product");
    }
    return sum;
  }

  function maxAbsVector(v) {
    let scale = 0;
    for (let i = 0; i < v.length; i++) scale = Math.max(scale, Math.abs(v[i]));
    return scale;
  }

  // 8. Norma L2. Penskalaan mencegah kuadrat nilai besar overflow terlalu dini.
  function vectorNorm(v) {
    vectorLength(v);
    const scale = maxAbsVector(v);
    if (scale === 0) return 0;
    let sumSquares = 0;
    for (let i = 0; i < v.length; i++) {
      const scaled = v[i] / scale;
      sumSquares += scaled * scaled;
    }
    return finiteResult(scale * Math.sqrt(sumSquares), "norma vektor");
  }

  // 9. Cosine memakai arah; vektor nol tidak mempunyai arah.
  function cosineSimilarity(u, v) {
    const n = vectorLength(u, "u");
    if (vectorLength(v, "v") !== n) {
      throw new RangeError("Cosine similarity memerlukan panjang vektor yang sama.");
    }
    const scaleU = maxAbsVector(u);
    const scaleV = maxAbsVector(v);
    if (scaleU === 0 || scaleV === 0) {
      throw new RangeError("Cosine similarity tidak terdefinisi untuk vektor nol.");
    }
    const a = [], b = [];
    for (let i = 0; i < n; i++) {
      a.push(u[i] / scaleU);
      b.push(v[i] / scaleV);
    }
    const result = dot(a, b) / (vectorNorm(a) * vectorNorm(b));
    // Koreksi pembulatan, misalnya 1.0000000000000002 menjadi 1.
    return Math.max(-1, Math.min(1, finiteResult(result, "cosine similarity")));
  }

  // 10. Euclidean distance adalah norma dari selisih vektor.
  function euclideanDistance(u, v) {
    const n = vectorLength(u, "u");
    if (vectorLength(v, "v") !== n) {
      throw new RangeError("Euclidean distance memerlukan panjang vektor yang sama.");
    }
    const difference = [];
    for (let i = 0; i < n; i++) {
      difference.push(finiteResult(u[i] - v[i], "selisih koordinat"));
    }
    return vectorNorm(difference);
  }

  function matVec(A, v) {
    const { rows, cols } = matrixShape(A);
    if (vectorLength(v) !== cols) {
      throw new RangeError("Jumlah kolom matriks harus sama dengan panjang vektor.");
    }
    const result = [];
    for (let i = 0; i < rows; i++) result.push(dot(A[i], v));
    return result;
  }

  function diagonal(values) {
    const n = vectorLength(values, "values");
    const D = [];
    for (let i = 0; i < n; i++) {
      D[i] = [];
      for (let j = 0; j < n; j++) D[i][j] = i === j ? values[i] : 0;
    }
    return D;
  }

  function normalizeWeights(priorities) {
    vectorLength(priorities, "priorities");
    let scale = 0;
    for (const value of priorities) {
      if (value < 0) throw new RangeError("Prioritas tidak boleh negatif.");
      scale = Math.max(scale, value);
    }
    if (scale === 0) throw new RangeError("Minimal satu prioritas harus positif.");
    const scaled = priorities.map(value => value / scale);
    let total = 0;
    for (const value of scaled) total += value;
    return scaled.map(value => value / total);
  }

  // X harus lengkap, sudah ternormalisasi, dan semua kriteria berarah benefit.
  function scoreRecommendations(X, priorities) {
    const { rows, cols } = matrixShape(X, "X");
    const weights = normalizeWeights(priorities);
    if (weights.length !== cols) {
      throw new RangeError("Satu bobot diperlukan untuk setiap kolom kriteria X.");
    }
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        if (X[i][j] < 0 || X[i][j] > 1) {
          throw new RangeError("Elemen X harus berada pada rentang 0 sampai 1.");
        }
      }
    }
    return {
      weights,
      scores: matVec(X, weights),
      contributions: matrixMultiply(X, diagonal(weights))
    };
  }

  function linearTransform(T, v) {
    return matVec(T, v);
  }

  // Daftar generator disimpan per baris; pada SPL setiap generator menjadi kolom.
  function analyzeSpan(generators, target, options = {}) {
    const shape = matrixShape(generators, "generators");
    if (vectorLength(target, "target") !== shape.cols) {
      throw new RangeError("Dimensi target harus sama dengan dimensi setiap generator.");
    }
    const system = solveSPL(transpose(generators), target, options);
    const uncertain = system.status === "near_singular";
    const inSpan = uncertain ? null : system.status !== "inconsistent";
    const coefficients = system.status === "unique" ? system.solution :
      system.status === "infinite" ? system.particularSolution : null;
    return {
      inSpan,
      independent: uncertain ? null : system.rankA === shape.rows,
      rank: system.rankA,
      coefficients,
      system
    };
  }

  /*
   * OBE dan SPL, ditulis manual untuk matriks kecil dalam pembelajaran.
   * Semua indeks baris/kolom pada API dimulai dari 0.
   * Semua fungsi mengembalikan salinan: input tidak diubah.
   */

  function linearRowIndex(index, rows, name) {
    if (!Number.isInteger(index) || index < 0 || index >= rows) {
      throw new RangeError(name + " harus berupa indeks baris yang valid.");
    }
  }

  function linearOptions(options) {
    if (options === null || typeof options !== "object" || Array.isArray(options)) {
      throw new TypeError("options harus berupa object.");
    }
  }

  function swapRows(A, i, j) {
    const { rows } = matrixShape(A);
    linearRowIndex(i, rows, "i");
    linearRowIndex(j, rows, "j");
    const result = cloneMatrix(A);
    [result[i], result[j]] = [result[j], result[i]];
    return result;
  }

  function scaleRow(A, i, factor) {
    const { rows, cols } = matrixShape(A);
    linearRowIndex(i, rows, "i");
    assertFiniteNumber(factor, "factor");
    if (factor === 0) {
      throw new RangeError("Faktor OBE tidak boleh nol.");
    }
    const result = cloneMatrix(A);
    for (let j = 0; j < cols; j++) {
      result[i][j] = finiteResult(result[i][j] * factor, "scaleRow");
    }
    return result;
  }

  function addRowMultiple(A, target, source, factor) {
    const { rows, cols } = matrixShape(A);
    linearRowIndex(target, rows, "target");
    linearRowIndex(source, rows, "source");
    if (target === source) {
      throw new RangeError("Baris sumber dan target harus berbeda.");
    }
    assertFiniteNumber(factor, "factor");
    const result = cloneMatrix(A);
    for (let j = 0; j < cols; j++) {
      const term = finiteResult(factor * A[source][j], "addRowMultiple: hasil kali");
      result[target][j] = finiteResult(A[target][j] + term, "addRowMultiple: jumlah");
    }
    return result;
  }

  /**
   * Gauss-Jordan dengan partial pivoting.
   * coefficientColumns membatasi pencarian pivot pada bagian koefisien.
   * Untuk [A|b], isi coefficientColumns dengan banyak kolom A.
   *
   * Dua ambang digunakan:
   * - epsilon * coefficientScale: kebijakan toleransi pengguna;
   * - roundoffFactor * coefficientReference[i]: perkiraan pembulatan baris.
   * Perkiraan kedua adalah heuristik, bukan jaminan galat formal.
   * RHS tidak pernah dipakai untuk menentukan ambang pivot koefisien.
   */
  function gaussJordan(A, options = {}) {
    const { rows, cols } = matrixShape(A);
    linearOptions(options);
    const coefficientColumns = options.coefficientColumns === undefined
      ? cols : options.coefficientColumns;
    if (!Number.isInteger(coefficientColumns)
        || coefficientColumns < 1 || coefficientColumns > cols) {
      throw new RangeError("coefficientColumns harus antara 1 dan jumlah kolom.");
    }
    const epsilon = checkEpsilon(options.epsilon === undefined
      ? DEFAULT_EPS : options.epsilon);
    const R = cloneMatrix(A);
    const pivotColumns = [];
    const steps = [];
    const coefficientReference = [];
    const rhsReference = [];
    let coefficientScale = 0;

    // Skala awal setiap baris: penting agar matriks kecil seragam tetap valid.
    for (let i = 0; i < rows; i++) {
      let rowScale = 0;
      for (let j = 0; j < coefficientColumns; j++) {
        rowScale = Math.max(rowScale, Math.abs(R[i][j]));
      }
      coefficientReference.push(rowScale);
      coefficientScale = Math.max(coefficientScale, rowScale);
      rhsReference.push(R[i].slice(coefficientColumns).map(Math.abs));
    }

    const pivotThreshold = epsilon * coefficientScale;
    const roundoffFactor = 32 * Number.EPSILON * Math.max(1, rows + cols);
    function record(operation, kind) {
      // Snapshot tidak berbagi array baris dengan R atau snapshot lain.
      steps.push({ operation, kind, matrix: cloneMatrix(R) });
    }
    record("Matriks awal", "initial");
    let pivotRow = 0;

    for (let col = 0; col < coefficientColumns && pivotRow < rows; col++) {
      // Partial pivoting: nilai mutlak terbesar pada kolom aktif.
      let bestRow = pivotRow;
      for (let i = pivotRow + 1; i < rows; i++) {
        if (Math.abs(R[i][col]) > Math.abs(R[bestRow][col])) bestRow = i;
      }
      const candidate = Math.abs(R[bestRow][col]);
      const roundoffBound = roundoffFactor * coefficientReference[bestRow];
      if (candidate <= Math.max(pivotThreshold, roundoffBound)) {
        // Jangan menghapus angka kecil: nilainya diperlukan untuk diagnosis.
        continue;
      }

      if (bestRow !== pivotRow) {
        [R[pivotRow], R[bestRow]] = [R[bestRow], R[pivotRow]];
        [coefficientReference[pivotRow], coefficientReference[bestRow]] =
          [coefficientReference[bestRow], coefficientReference[pivotRow]];
        [rhsReference[pivotRow], rhsReference[bestRow]] =
          [rhsReference[bestRow], rhsReference[pivotRow]];
        record("R" + (pivotRow + 1) + " ↔ R" + (bestRow + 1), "swap");
      }

      const pivot = R[pivotRow][col];
      if (pivot !== 1) {
        // Pembagian langsung menghindari 1/pivot yang dapat overflow dahulu.
        for (let j = 0; j < cols; j++) {
          R[pivotRow][j] = finiteResult(R[pivotRow][j] / pivot, "Gauss-Jordan: pembagian");
        }
        coefficientReference[pivotRow] = finiteResult(
          coefficientReference[pivotRow] / Math.abs(pivot), "skala koefisien");
        for (let k = 0; k < cols - coefficientColumns; k++) {
          rhsReference[pivotRow][k] = finiteResult(
            rhsReference[pivotRow][k] / Math.abs(pivot), "skala RHS");
        }
        R[pivotRow][col] = 1;
        record("R" + (pivotRow + 1) + " ← R" + (pivotRow + 1)
          + " / (" + pivot + ")", "scale");
      }

      // Hilangkan koefisien pivot di semua baris lain, termasuk di atas pivot.
      for (let i = 0; i < rows; i++) {
        if (i === pivotRow || R[i][col] === 0) continue;
        const factor = -R[i][col];
        for (let j = 0; j < cols; j++) {
          const term = finiteResult(factor * R[pivotRow][j], "Gauss-Jordan: hasil kali");
          R[i][j] = finiteResult(R[i][j] + term, "Gauss-Jordan: eliminasi");
        }
        coefficientReference[i] = Math.max(coefficientReference[i], finiteResult(
          Math.abs(factor) * coefficientReference[pivotRow], "skala koefisien"));
        for (let k = 0; k < cols - coefficientColumns; k++) {
          rhsReference[i][k] = Math.max(rhsReference[i][k], finiteResult(
            Math.abs(factor) * rhsReference[pivotRow][k], "skala RHS"));
        }
        // Hanya posisi yang secara aljabar dieliminasi yang ditetapkan nol.
        R[i][col] = 0;
        record("R" + (i + 1) + " ← R" + (i + 1) + " + (" + factor
          + ") R" + (pivotRow + 1), "add");
      }
      pivotColumns.push(col);
      pivotRow++;
    }

    // Pivot kecil yang diabaikan tetapi melebihi pembulatan tetap bermakna.
    const unresolvedRows = [];
    for (let i = pivotRow; i < rows; i++) {
      const bound = roundoffFactor * coefficientReference[i];
      for (let j = 0; j < coefficientColumns; j++) {
        if (Math.abs(R[i][j]) > bound) {
          unresolvedRows.push(i);
          break;
        }
      }
    }
    const nearSingular = unresolvedRows.length > 0;
    return {
      rref: cloneMatrix(R),
      pivotColumns,
      rank: pivotColumns.length,
      steps,
      epsilon,
      coefficientColumns,
      coefficientScale,
      pivotThreshold,
      roundoffFactor,
      coefficientReference: coefficientReference.slice(),
      rhsReference: rhsReference.map(row => row.slice()),
      unresolvedRows,
      nearSingular,
      warnings: nearSingular
        ? ["Ada koefisien kecil yang masih bermakna. Rank belum dapat dipastikan pada toleransi ini."]
        : []
    };
  }

  function linearResidualNorm(A, x, b) {
    const residual = [];
    let scale = 0;
    for (let i = 0; i < A.length; i++) {
      let value = 0;
      for (let j = 0; j < x.length; j++) {
        const term = finiteResult(A[i][j] * x[j], "residu: hasil kali");
        value = finiteResult(value + term, "residu: penjumlahan");
      }
      const ri = finiteResult(value - b[i], "residu: selisih");
      residual.push(ri);
      scale = Math.max(scale, Math.abs(ri));
    }
    if (scale === 0) return 0;
    let sumSquares = 0;
    for (const ri of residual) sumSquares += (ri / scale) ** 2;
    return finiteResult(scale * Math.sqrt(sumSquares), "norma residu");
  }

  /**
   * Menyelesaikan A x = b untuk A persegi atau persegi panjang.
   * Rank dan klasifikasi adalah hasil numerik dengan toleransi, bukan bukti
   * simbolik. near_singular sengaja tidak mengarang satu solusi atau menyebut
   * sistem pasti memiliki tak hingga solusi.
   */
  function solveSPL(A, b, options = {}) {
    const { rows, cols } = matrixShape(A);
    const length = vectorLength(b, "b");
    if (length !== rows) throw new RangeError("Panjang b harus sama dengan jumlah baris A.");
    linearOptions(options);
    const epsilon = checkEpsilon(options.epsilon === undefined
      ? DEFAULT_EPS : options.epsilon);
    const augmented = A.map((row, i) => [...row, b[i]]);
    const reduced = gaussJordan(augmented, { coefficientColumns: cols, epsilon });
    const { rref, pivotColumns, rank, roundoffFactor } = reduced;
    const freeColumns = [];
    for (let j = 0; j < cols; j++) {
      if (!pivotColumns.includes(j)) freeColumns.push(j);
    }

    let inconsistent = false;
    let uncertainRHS = false;
    for (let i = rank; i < rows; i++) {
      if (reduced.unresolvedRows.includes(i)) continue;
      const rhs = Math.abs(rref[i][cols]);
      const reference = reduced.rhsReference[i][0];
      const roundoffBound = roundoffFactor * reference;
      const toleranceBound = Math.max(epsilon * reference, roundoffBound);
      if (rhs > toleranceBound) inconsistent = true;
      else if (rhs > roundoffBound) uncertainRHS = true;
    }

    const result = {
      status: null,
      solution: null,
      particularSolution: null,
      nullspaceBasis: [],
      freeColumns,
      rankA: rank,
      rankAugmented: null,
      residualNorm: null,
      ...reduced
    };
    if (inconsistent) {
      result.status = "inconsistent";
      result.rankAugmented = rank + 1;
      return result;
    }
    if (reduced.nearSingular || uncertainRHS) {
      result.status = "near_singular";
      result.nearSingular = true;
      if (uncertainRHS) {
        result.warnings.push("Selisih RHS berada di antara perkiraan pembulatan dan toleransi pengguna.");
      }
      return result;
    }

    const particular = Array(cols).fill(0);
    for (let i = 0; i < pivotColumns.length; i++) {
      particular[pivotColumns[i]] = rref[i][cols];
    }
    result.particularSolution = particular;
    result.residualNorm = linearResidualNorm(A, particular, b);
    result.rankAugmented = rank;

    if (rank === cols) {
      result.status = "unique";
      result.solution = particular.slice();
      return result;
    }

    result.status = "infinite";
    for (const freeCol of freeColumns) {
      const basisVector = Array(cols).fill(0);
      basisVector[freeCol] = 1;
      for (let i = 0; i < pivotColumns.length; i++) {
        const value = -rref[i][freeCol];
        basisVector[pivotColumns[i]] = value === 0 ? 0 : value;
      }
      result.nullspaceBasis.push(basisVector);
    }
    return result;
  }

  /**
   * Kovarians sampel untuk eksplorasi hubungan antarkriteria.
   * Baris = coffee shop/sampel; kolom = kriteria numerik yang sebanding.
   * C = Z^T Z / (n - 1), dengan Z[i][j] = data[i][j] - mean[j].
   * Data kosong/null harus ditangani sebelum fungsi ini, bukan diganti nol.
   */
  function sampleCovariance(data) {
    const { rows: n, cols: p } = matrixShape(data, "data");
    if (n < 2) {
      throw new RangeError("Kovarians sampel membutuhkan sedikitnya 2 baris data.");
    }

    const mean = Array(p).fill(0);
    for (let j = 0; j < p; j++) {
      // Penjumlahan dalam skala kecil mencegah overflow pada rata-rata.
      let columnScale = 0;
      for (let i = 0; i < n; i++) {
        columnScale = Math.max(columnScale, Math.abs(data[i][j]));
      }
      if (columnScale === 0) continue;

      let scaledSum = 0;
      for (let i = 0; i < n; i++) {
        scaledSum += data[i][j] / columnScale;
      }
      mean[j] = finiteResult(
        columnScale * (scaledSum / n),
        `Rata-rata kolom ${j}`
      );
    }

    const centered = data.map((row) =>
      row.map((value, j) => finiteResult(value - mean[j], "Pemusatan data"))
    );
    const covariance = scalarMultiply(
      matrixMultiply(transpose(centered), centered),
      1 / (n - 1)
    );

    return { mean, centered, covariance };
  }

  /**
   * Solusi analitik eigen untuk matriks REAL SIMETRIS 2 x 2.
   * A = [[a,b],[b,d]], lambda = (a+d +/- sqrt((a-d)^2+4b^2))/2.
   * Epsilon hanya toleransi simetri, bukan alasan menghapus eigen kecil.
   * Kovarians dan eigen dipakai untuk demonstrasi arah variasi data,
   * bukan untuk menggantikan bobot preferensi pengguna.
   */
  function eigenSymmetric2x2(A, { epsilon = DEFAULT_EPS } = {}) {
    checkEpsilon(epsilon);
    const { rows, cols } = matrixShape(A, "A");
    if (rows !== 2 || cols !== 2) {
      throw new RangeError("Fungsi eigen ini hanya menerima matriks 2 x 2.");
    }

    const inputScale = Math.max(
      Math.abs(A[0][0]), Math.abs(A[0][1]),
      Math.abs(A[1][0]), Math.abs(A[1][1])
    );
    if (inputScale !== 0) {
      const symmetryDifference = Math.abs(
        A[0][1] / inputScale - A[1][0] / inputScale
      );
      if (symmetryDifference > epsilon) {
        throw new RangeError("Matriks harus simetris: A[0][1] = A[1][0].");
      }
    }

    const a = A[0][0];
    const d = A[1][1];
    const symmetryAdjusted = A[0][1] !== A[1][0];
    // Pembagian sebelum penjumlahan mencegah overflow saat merata-ratakan.
    const b = symmetryAdjusted ? A[0][1] / 2 + A[1][0] / 2 : A[0][1];
    const matrixUsed = [[a, b], [b, d]];
    const scale = Math.max(Math.abs(a), Math.abs(b), Math.abs(d));

    // Untuk diagonal, nilai kecil seperti 1e-12 dipertahankan persis.
    let eigenvalues;
    let eigenvectors;
    let status;
    if (b === 0) {
      status = a === d ? "repeated" : "distinct";
      if (a >= d) {
        eigenvalues = [a, d];
        eigenvectors = [[1, 0], [0, 1]];
      } else {
        eigenvalues = [d, a];
        eigenvectors = [[0, 1], [1, 0]];
      }
    } else {
      status = "distinct";
      const as = a / scale;
      const bs = b / scale;
      const ds = d / scale;
      const delta = as - ds;
      // vectorNorm memakai algoritma manual berskala, sehingga kuadrat
      // bilangan sangat kecil tidak langsung hilang karena underflow.
      const gap = vectorNorm([delta, 2 * bs]);
      const trace = as + ds;
      const determinant = as * ds - bs * bs;

      let high;
      let low;
      if (trace >= 0) {
        high = (trace + gap) / 2;
        // lambda1 * lambda2 = det(A): kurangi cancellation pada lambda kecil.
        low = high === 0 ? (trace - gap) / 2 : determinant / high;
      } else {
        low = (trace - gap) / 2;
        high = low === 0 ? (trace + gap) / 2 : determinant / low;
      }
      eigenvalues = [
        finiteResult(high * scale, "Nilai eigen pertama"),
        finiteResult(low * scale, "Nilai eigen kedua")
      ];

      // Dua kandidat ini setara dengan 2*(lambda-d,b) dan
      // 2*(b,lambda-a), tetapi memakai gap menghindari pengurangan
      // lambda-a ketika dua eigenvalue berdekatan.
      let candidate = delta >= 0 ? [gap + delta, 2 * bs] : [2 * bs, gap - delta];
      const candidateNorm = vectorNorm(candidate);
      if (candidateNorm === 0) {
        // Hanya terjadi bila rentang skala melampaui resolusi Number.
        // Untuk a=d dan b!=0, arah eigen tetap (1,sign(b)).
        candidate = [1 / Math.sqrt(2), Math.sign(b) / Math.sqrt(2)];
      } else {
        candidate = candidate.map((value) => value / candidateNorm);
      }

      const canonicalSign = (v) => {
        const firstNonzero = v.find((value) => value !== 0);
        return firstNonzero < 0 ? v.map((value) => -value) : v;
      };
      const first = canonicalSign(candidate);
      const second = canonicalSign([-first[1], first[0]]);
      eigenvectors = [first, second];
    }

    // Semua evaluasi residual dihitung dalam skala kecil terlebih dahulu.
    // residualNorms[k] = ||matrixUsed*q_k - lambda_k*q_k||_2.
    // relativeResidualNorms membaginya dengan ||matrixUsed||_F.
    const residualFor = (matrix, q, lambda) => {
      if (inputScale === 0) return 0;
      const lambdaScaled = lambda / inputScale;
      const r0 = matrix[0][0] / inputScale * q[0]
        + matrix[0][1] / inputScale * q[1] - lambdaScaled * q[0];
      const r1 = matrix[1][0] / inputScale * q[0]
        + matrix[1][1] / inputScale * q[1] - lambdaScaled * q[1];
      return vectorNorm([r0, r1]);
    };
    const scaledResiduals = eigenvectors.map((q, k) =>
      residualFor(matrixUsed, q, eigenvalues[k])
    );
    const residualNorms = scaledResiduals.map((value) =>
      finiteResult(value * inputScale, "Norma residual eigen")
    );
    const originalResidualNorms = eigenvectors.map((q, k) =>
      finiteResult(
        residualFor(A, q, eigenvalues[k]) * inputScale,
        "Norma residual eigen pada matriks masukan"
      )
    );
    const scaledFrobenius = inputScale === 0 ? 0 : vectorNorm([
      a / inputScale, b / inputScale, b / inputScale, d / inputScale
    ]);
    const relativeResidualNorms = scaledResiduals.map((value) =>
      scaledFrobenius === 0 ? 0 : value / scaledFrobenius
    );

    return {
      status,
      eigenvalues,
      eigenvectors,
      residualNorms,
      originalResidualNorms,
      relativeResidualNorms,
      symmetryAdjusted,
      matrixUsed,
      // Number bisa gagal membedakan dua nilai yang jaraknya amat kecil.
      resolutionLimited: status === "distinct" && eigenvalues[0] === eigenvalues[1]
    };
  }

  return Object.freeze({
    DEFAULT_EPS, matrixShape, vectorLength,
    matrixAdd, matrixMultiply, transpose, scalarMultiply, det2, det3,
    swapRows, scaleRow, addRowMultiple, gaussJordan, solveSPL,
    dot, vectorNorm, cosineSimilarity, euclideanDistance,
    matVec, diagonal, normalizeWeights, scoreRecommendations,
    analyzeSpan, linearTransform, sampleCovariance, eigenSymmetric2x2
  });
});
