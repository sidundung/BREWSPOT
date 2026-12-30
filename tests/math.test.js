'use strict';

// Jalankan: node brewspot_math.test.js
// Hanya menggunakan assert bawaan Node.js; tidak ada pustaka aljabar matriks.
const assert = require('node:assert/strict');
const math = require('../js/brewspot_math.js');

const tests = [];
function test(name, run) {
  tests.push({ name, run });
}

// Toleransi absolut membantu nilai dekat nol; toleransi relatif mengikuti skala.
function close(actual, expected, { absolute = 1e-11, relative = 1e-10 } = {}) {
  assert.equal(typeof actual, 'number', 'Hasil harus berupa number.');
  assert.ok(Number.isFinite(actual), 'Hasil harus berupa angka berhingga.');
  const error = Math.abs(actual - expected);
  const limit = absolute + relative * Math.abs(expected);
  assert.ok(error <= limit,
    `Diharapkan ${expected}, diperoleh ${actual}; galat ${error} > ${limit}.`);
}

function vectorClose(actual, expected, options) {
  assert.ok(Array.isArray(actual), 'Hasil harus berupa array.');
  assert.equal(actual.length, expected.length, 'Panjang vektor berbeda.');
  expected.forEach((value, i) => close(actual[i], value, options));
}

function matrixClose(actual, expected, options) {
  assert.ok(Array.isArray(actual), 'Hasil harus berupa array baris.');
  assert.equal(actual.length, expected.length, 'Jumlah baris berbeda.');
  expected.forEach((row, i) => vectorClose(actual[i], row, options));
}

function copy(value) {
  return JSON.parse(JSON.stringify(value));
}

// Verifikasi persamaan dengan penjumlahan langsung, bukan solver lain.
function satisfies(A, x, b, options) {
  assert.equal(x.length, A[0].length);
  A.forEach((row, i) => {
    let sum = 0;
    row.forEach((a, j) => { sum += a * x[j]; });
    close(sum, b[i], options);
  });
}

function verifyEigen(A, result, expectedValues, expectedStatus) {
  assert.equal(result.status, expectedStatus);
  vectorClose(result.eigenvalues, expectedValues);
  assert.equal(result.eigenvectors.length, 2);
  assert.equal(result.residualNorms.length, 2);

  // q dan -q adalah vektor eigen yang sama-sama sah: jangan uji tandanya.
  for (let k = 0; k < 2; k += 1) {
    const q = result.eigenvectors[k];
    assert.equal(q.length, 2);
    close(q[0] * q[0] + q[1] * q[1], 1);
    const lambda = result.eigenvalues[k];
    const r0 = A[0][0] * q[0] + A[0][1] * q[1] - lambda * q[0];
    const r1 = A[1][0] * q[0] + A[1][1] * q[1] - lambda * q[1];
    close(r0, 0);
    close(r1, 0);
    close(result.residualNorms[k], Math.sqrt(r0 * r0 + r1 * r1));
  }
  const [q1, q2] = result.eigenvectors;
  close(q1[0] * q2[0] + q1[1] * q2[1], 0);
}

const A = [[1, 2], [3, 4]];
const B = [[5, 6], [7, 8]];
const X = [[0.8, 0.8, 0.5], [0.9, 0.6, 1], [1, 0.4, 0.5]];

test('API yang dipakai contoh tersedia', () => {
  const names = [
    'matrixAdd', 'matrixMultiply', 'transpose', 'scalarMultiply',
    'det2', 'det3', 'swapRows', 'scaleRow', 'addRowMultiple',
    'gaussJordan', 'solveSPL', 'dot', 'vectorNorm', 'cosineSimilarity',
    'euclideanDistance', 'matVec', 'normalizeWeights',
    'scoreRecommendations', 'analyzeSpan', 'linearTransform',
    'sampleCovariance', 'eigenSymmetric2x2',
  ];
  names.forEach(name => assert.equal(typeof math[name], 'function', name));
});

test('penjumlahan matriks 2 × 2 sesuai hitungan manual', () => {
  matrixClose(math.matrixAdd(A, B), [[6, 8], [10, 12]]);
});

test('perkalian matriks 2 × 2 sesuai hitungan manual', () => {
  matrixClose(math.matrixMultiply(A, B), [[19, 22], [43, 50]]);
});

test('perkalian persegi panjang: (2 × 3)(3 × 2) menghasilkan 2 × 2', () => {
  const M = [[1, 2, 3], [4, 5, 6]];
  const N = [[7, 8], [9, 10], [11, 12]];
  matrixClose(math.matrixMultiply(M, N), [[58, 64], [139, 154]]);
});

test('transpose matriks 2 × 3 menghasilkan 3 × 2', () => {
  matrixClose(math.transpose([[1, 2, 3], [4, 5, 6]]),
    [[1, 4], [2, 5], [3, 6]]);
});

test('perkalian skalar mendukung bilangan negatif dan nol', () => {
  matrixClose(math.scalarMultiply(A, -2), [[-2, -4], [-6, -8]]);
  matrixClose(math.scalarMultiply(A, 0), [[0, 0], [0, 0]]);
});

test('determinan 2 × 2 dan 3 × 3 sesuai ekspansi manual', () => {
  close(math.det2(A), -2);
  const M = [[1, 0, -1], [-2, 1, 0], [1, 1, 1]];
  close(math.det3(M), 4);
  close(math.det3([[1, 2, 3], [2, 4, 6], [0, 1, 1]]), 0);
});

test('ukuran yang tidak cocok ditolak oleh operasi matriks', () => {
  assert.throws(() => math.matrixAdd(A, [[1, 2, 3], [4, 5, 6]]));
  assert.throws(() => math.matrixMultiply(A, [[1, 2, 3]]));
  assert.throws(() => math.det2([[1, 2, 3], [4, 5, 6]]));
  assert.throws(() => math.det3(A));
  assert.throws(() => math.matVec(A, [1, 2, 3]));
});

test('matriks kosong, ragged, dan sparse ditolak', () => {
  const sparseRow = [1, 2];
  delete sparseRow[1];
  const sparseMatrix = [[1], [2]];
  delete sparseMatrix[1];
  const invalid = [[], [[]], [[1, 2], [3]], [sparseRow], sparseMatrix];
  invalid.forEach(M => assert.throws(() => math.transpose(M)));
});

test('null, string, NaN, Infinity, dan boolean bukan data numerik valid', () => {
  const invalid = [null, undefined, '3', NaN, Infinity, -Infinity, true];
  invalid.forEach(value => {
    assert.throws(() => math.matrixAdd([[value]], [[1]]));
    assert.throws(() => math.dot([value], [1]));
    assert.throws(() => math.scalarMultiply([[1]], value));
  });
  assert.throws(() => math.transpose(null));
  assert.throws(() => math.vectorNorm(null));
});

test('hasil overflow ditolak meskipun seluruh angka masukan berhingga', () => {
  assert.throws(() => math.matrixAdd([[1e308]], [[1e308]]), RangeError);
  assert.throws(() => math.scalarMultiply([[1e308]], 2), RangeError);
  assert.throws(() => math.dot([1e308], [2]), RangeError);
});

test('operasi dasar tidak mengubah matriks masukan atau berbagi baris', () => {
  const originalA = copy(A);
  const originalB = copy(B);
  const results = [math.matrixAdd(A, B), math.matrixMultiply(A, B),
    math.transpose(A), math.scalarMultiply(A, 2)];
  results.forEach(result => {
    assert.notStrictEqual(result, A);
    result.forEach(row => assert.ok(!A.includes(row)));
    result[0][0] = 999;
  });
  assert.deepEqual(A, originalA);
  assert.deepEqual(B, originalB);
});

test('tiga OBE menghasilkan nilai manual tanpa mengubah masukan', () => {
  const original = copy(A);
  matrixClose(math.swapRows(A, 0, 1), [[3, 4], [1, 2]]);
  matrixClose(math.scaleRow(A, 0, 2), [[2, 4], [3, 4]]);
  matrixClose(math.addRowMultiple(A, 1, 0, -3), [[1, 2], [0, -2]]);
  assert.deepEqual(A, original);
});

test('OBE menolak indeks salah dan operasi yang bukan OBE sah', () => {
  [-1, 2, 0.5, '0', NaN].forEach(index => {
    assert.throws(() => math.swapRows(A, index, 1));
    assert.throws(() => math.scaleRow(A, index, 2));
    assert.throws(() => math.addRowMultiple(A, 0, index, 2));
  });
  assert.throws(() => math.scaleRow(A, 0, 0));
  assert.throws(() => math.addRowMultiple(A, 0, 0, 2));
  assert.throws(() => math.scaleRow(A, 0, Infinity));
  assert.throws(() => math.addRowMultiple(A, 1, 0, NaN));
});

test('Gauss–Jordan menghasilkan RREF, pivot, dan rank contoh bobot', () => {
  const augmented = [[1, 0, -1, 0], [-2, 1, 0, 0], [1, 1, 1, 1]];
  const result = math.gaussJordan(augmented, { coefficientColumns: 3 });
  matrixClose(result.rref, [[1, 0, 0, 0.25], [0, 1, 0, 0.5], [0, 0, 1, 0.25]]);
  assert.deepEqual(result.pivotColumns, [0, 1, 2]);
  assert.equal(result.rank, 3);
});

test('pivot awal nol ditangani dengan pertukaran baris', () => {
  const result = math.solveSPL([[0, 1], [1, 1]], [2, 3]);
  assert.equal(result.status, 'unique');
  vectorClose(result.solution, [1, 2]);
});

test('snapshot OBE saling terpisah dan masukan tetap utuh', () => {
  const augmented = [[0, 1, 2], [1, 1, 3]];
  const original = copy(augmented);
  const result = math.gaussJordan(augmented, { coefficientColumns: 2 });
  assert.ok(result.steps.length >= 2);
  const first = result.steps[0].matrix;
  const second = result.steps[1].matrix;
  const savedSecond = copy(second);
  const savedRref = copy(result.rref);
  assert.notStrictEqual(first, second);
  assert.notStrictEqual(first[0], second[0]);
  first[0][0] = 12345;
  assert.deepEqual(second, savedSecond);
  assert.deepEqual(result.rref, savedRref);
  assert.deepEqual(augmented, original);
});

test('SPL 3 variabel memberikan bobot 1/4, 1/2, 1/4', () => {
  const M = [[1, 0, -1], [-2, 1, 0], [1, 1, 1]];
  const b = [0, 0, 1];
  const originalM = copy(M);
  const originalB = copy(b);
  const result = math.solveSPL(M, b);
  assert.equal(result.status, 'unique');
  vectorClose(result.solution, [0.25, 0.5, 0.25]);
  satisfies(M, result.solution, b);
  assert.deepEqual(M, originalM);
  assert.deepEqual(b, originalB);
});

test('SPL kurang persamaan memberikan solusi khusus dan basis ruang nol', () => {
  const M = [[1, 0, 1], [0, 1, 1]];
  const b = [2, 3];
  const result = math.solveSPL(M, b);
  assert.equal(result.status, 'infinite');
  satisfies(M, result.particularSolution, b);
  assert.equal(result.nullspaceBasis.length, 1);
  satisfies(M, result.nullspaceBasis[0], [0, 0]);
  assert.ok(result.nullspaceBasis[0].some(value => Math.abs(value) > 1e-8));
});

test('SPL lebih persamaan yang konsisten tetap memiliki solusi unik', () => {
  const result = math.solveSPL([[1, 0], [0, 1], [1, 1]], [2, 3, 5]);
  assert.equal(result.status, 'unique');
  vectorClose(result.solution, [2, 3]);
});

test('SPL dengan persamaan saling bertentangan dikenali', () => {
  const result = math.solveSPL([[1, 1], [2, 2]], [2, 5]);
  assert.equal(result.status, 'inconsistent');
});

test('ketergantungan desimal tidak menghasilkan solusi unik semu', () => {
  const M = [[3, 0.3], [1, 0.1]];
  const b = [3.3, 1.1];
  const result = math.solveSPL(M, b);
  assert.equal(result.status, 'infinite');
  satisfies(M, result.particularSolution, b);
});

test('sistem nol konsisten dan sistem nol bertentangan dibedakan', () => {
  const zero = [[0, 0], [0, 0]];
  const consistent = math.solveSPL(zero, [0, 0]);
  assert.equal(consistent.status, 'infinite');
  assert.equal(consistent.nullspaceBasis.length, 2);
  assert.equal(math.solveSPL(zero, [0, 1]).status, 'inconsistent');
});

test('skala kecil seragam tidak otomatis dianggap sebagai matriks nol', () => {
  const result = math.solveSPL([[1e-12, 0], [0, 2e-12]], [1e-12, 4e-12]);
  assert.equal(result.status, 'unique');
  vectorClose(result.solution, [1, 2]);
});

test('sistem hampir singular diberi status yang jujur', () => {
  const result = math.solveSPL([[1, 0], [0, 1e-12]], [1, 1e-12]);
  assert.equal(result.status, 'near_singular');
});

test('SPL dan Gauss–Jordan menolak data atau opsi tidak valid', () => {
  assert.throws(() => math.solveSPL(A, [1]));
  assert.throws(() => math.solveSPL(A, [1, null]));
  assert.throws(() => math.solveSPL([[1, 2], [3]], [1, 2]));
  assert.throws(() => math.solveSPL(A, [1, 2], { epsilon: 0 }));
  assert.throws(() => math.solveSPL(A, [1, 2], { epsilon: NaN }));
  assert.throws(() => math.gaussJordan(A, { coefficientColumns: 3 }));
  assert.throws(() => math.gaussJordan(A, { coefficientColumns: 1.5 }));
});

test('dot product adalah jumlah hasil kali komponen bersesuaian', () => {
  close(math.dot([1, 2, 3], [4, 5, 6]), 32);
  close(math.dot([1, -1], [1, 1]), 0);
});

test('norma vektor mengikuti contoh segitiga 3–4–5', () => {
  close(math.vectorNorm([3, 4]), 5);
  close(math.vectorNorm([0, 0]), 0);
});

test('cosine similarity: searah, tegak lurus, berlawanan, dan contoh manual', () => {
  close(math.cosineSimilarity([1, 2], [2, 4]), 1);
  close(math.cosineSimilarity([1, 0], [0, 1]), 0);
  close(math.cosineSimilarity([1, 0], [-1, 0]), -1);
  close(math.cosineSimilarity([3, 4], [4, 3]), 24 / 25);
});

test('cosine similarity menolak vektor nol, tidak mengarang nilai kemiripan', () => {
  assert.throws(() => math.cosineSimilarity([0, 0], [1, 2]), RangeError);
  assert.throws(() => math.cosineSimilarity([1, 2], [0, 0]), RangeError);
});

test('jarak Euclidean menghasilkan 5 untuk selisih [3, 4]', () => {
  close(math.euclideanDistance([1, 2], [4, 6]), 5);
  close(math.euclideanDistance([2, -1], [2, -1]), 0);
});

test('operasi vektor menolak panjang berbeda, kosong, dan sparse', () => {
  const sparse = [1, 2];
  delete sparse[0];
  [math.dot, math.cosineSimilarity, math.euclideanDistance].forEach(operation => {
    assert.throws(() => operation([1], [1, 2]));
    assert.throws(() => operation([], []));
    assert.throws(() => operation(sparse, [1, 2]));
  });
  assert.throws(() => math.vectorNorm([]));
  assert.throws(() => math.vectorNorm(sparse));
});

test('norma dan cosine tetap stabil pada skala angka yang besar', () => {
  close(math.vectorNorm([3e200, 4e200]), 5e200, { absolute: 0, relative: 1e-12 });
  close(math.cosineSimilarity([3e200, 4e200], [4e200, 3e200]), 24 / 25);
});

test('matriks × vektor menghasilkan skor setiap coffee shop', () => {
  vectorClose(math.matVec(X, [0.25, 0.5, 0.25]), [0.725, 0.775, 0.575]);
});

test('normalisasi prioritas mengubah 1:2:1 menjadi bobot berjumlah satu', () => {
  vectorClose(math.normalizeWeights([1, 2, 1]), [0.25, 0.5, 0.25]);
  vectorClose(math.normalizeWeights([0, 3, 0]), [0, 1, 0]);
  assert.throws(() => math.normalizeWeights([0, 0, 0]));
  assert.throws(() => math.normalizeWeights([1, -1, 1]));
  assert.throws(() => math.normalizeWeights([1, null, 1]));
});

test('skor rekomendasi memuat kontribusi kriteria yang dapat dijelaskan', () => {
  const original = copy(X);
  const priorities = [1, 2, 1];
  const result = math.scoreRecommendations(X, priorities);
  vectorClose(result.weights, [0.25, 0.5, 0.25]);
  vectorClose(result.scores, [0.725, 0.775, 0.575]);
  matrixClose(result.contributions,
    [[0.2, 0.4, 0.125], [0.225, 0.3, 0.25], [0.25, 0.2, 0.125]]);
  assert.deepEqual(X, original);
  assert.deepEqual(priorities, [1, 2, 1]);
  assert.throws(() => math.scoreRecommendations(X, [1, 2]));
  assert.throws(() => math.scoreRecommendations([[0.5, null]], [1, 1]));
  assert.throws(() => math.scoreRecommendations([[0.5, 1.1]], [1, 1]));
  assert.throws(() => math.scoreRecommendations([[-0.1, 0.5]], [1, 1]));
});

test('ruang bentangan: target berada dalam span dua generator bebas', () => {
  const generators = [[1, 0, 0], [0, 1, 0]];
  const result = math.analyzeSpan(generators, [2, 3, 0]);
  assert.equal(result.inSpan, true);
  assert.equal(result.independent, true);
  assert.equal(result.rank, 2);
  vectorClose(result.coefficients, [2, 3]);
});

test('ruang bentangan: target di luar span tidak diberi koefisien palsu', () => {
  const result = math.analyzeSpan([[1, 0, 0], [0, 1, 0]], [0, 0, 1]);
  assert.equal(result.inSpan, false);
  assert.equal(result.rank, 2);
});

test('generator bergantung tetap membentang target, tetapi bukan basis', () => {
  const generators = [[1, 0, 0], [0, 1, 0], [1, 1, 0]];
  const result = math.analyzeSpan(generators, [2, 3, 0]);
  assert.equal(result.inSpan, true);
  assert.equal(result.independent, false);
  assert.equal(result.rank, 2);
  const c = result.coefficients;
  close(c[0] + c[2], 2);
  close(c[1] + c[2], 3);
});

test('analisis span menolak generator yang dimensinya tidak sesuai', () => {
  assert.throws(() => math.analyzeSpan([[1, 0], [0, 1, 0]], [1, 1]));
  assert.throws(() => math.analyzeSpan([[1, 0]], [1, 1, 1]));
});

test('transformasi linear mengubah vektor R³ menjadi R²', () => {
  const T = [[1, 0, 1], [0, 2, 0]];
  vectorClose(math.linearTransform(T, [1, 2, 3]), [4, 4]);
  // u=[1,0,1], v=[0,1,2]: T(u+v)=T(u)+T(v)=[4,2].
  vectorClose(math.linearTransform(T, [1, 1, 3]), [4, 2]);
  // T(3u)=3T(u)=[6,0].
  vectorClose(math.linearTransform(T, [3, 0, 3]), [6, 0]);
});

test('kovarians sampel memakai pemusatan dan pembagi n−1', () => {
  const data = [[0.8, 0.8], [0.9, 0.6], [1, 0.4]];
  const original = copy(data);
  const result = math.sampleCovariance(data);
  vectorClose(result.mean, [0.9, 0.6]);
  matrixClose(result.centered, [[-0.1, 0.2], [0, 0], [0.1, -0.2]]);
  matrixClose(result.covariance, [[0.01, -0.02], [-0.02, 0.04]]);
  assert.deepEqual(data, original);
  assert.throws(() => math.sampleCovariance([[1, 2]]));
  assert.throws(() => math.sampleCovariance([[1, null], [2, 3]]));
});

test('eigen matriks kovarians memenuhi Aq=λq dan vektor saling ortogonal', () => {
  const C = [[0.01, -0.02], [-0.02, 0.04]];
  const original = copy(C);
  verifyEigen(C, math.eigenSymmetric2x2(C), [0.05, 0], 'distinct');
  assert.deepEqual(C, original);
});

test('eigen diagonal dengan nilai negatif diurutkan dari terbesar', () => {
  const D = [[-3, 0], [0, 2]];
  verifyEigen(D, math.eigenSymmetric2x2(D), [2, -3], 'distinct');
});

test('matriks eigen berulang dan matriks nol mengembalikan basis sah', () => {
  const repeated = [[4, 0], [0, 4]];
  verifyEigen(repeated, math.eigenSymmetric2x2(repeated), [4, 4], 'repeated');
  const zero = [[0, 0], [0, 0]];
  verifyEigen(zero, math.eigenSymmetric2x2(zero), [0, 0], 'repeated');
});

test('eigen yang kecil tetap dipertahankan, tidak otomatis menjadi nol', () => {
  const result = math.eigenSymmetric2x2([[1, 0], [0, 1e-12]]);
  assert.equal(result.status, 'distinct');
  close(result.eigenvalues[1], 1e-12, { absolute: 1e-24, relative: 1e-10 });
});

test('eigen yang hampir sama dibedakan dari eigen yang tepat berulang', () => {
  const M = [[1, 1e-12], [1e-12, 1]];
  const result = math.eigenSymmetric2x2(M);
  verifyEigen(M, result, [1 + 1e-12, 1 - 1e-12], 'distinct');
  assert.ok(result.eigenvalues[0] > result.eigenvalues[1]);
  // Karena kedua diagonal tepat sama, arah dominan harus [1,1]/√2,
  // hingga perubahan tanda. Basis koordinat sembarang belum cukup.
  const dominant = result.eigenvectors[0];
  close(Math.abs(dominant[0]), Math.SQRT1_2);
  close(Math.abs(dominant[1]), Math.SQRT1_2);
  assert.ok(dominant[0] * dominant[1] > 0);
});

test('demonstrasi eigen 2 × 2 menolak matriks tidak simetris dan ukuran lain', () => {
  assert.throws(() => math.eigenSymmetric2x2([[1, 2], [0, 1]]));
  assert.throws(() => math.eigenSymmetric2x2([[1, 0, 0], [0, 1, 0], [0, 0, 1]]));
  assert.throws(() => math.eigenSymmetric2x2([[1, NaN], [NaN, 1]]));
});

let passed = 0;
let failed = 0;
for (const { name, run } of tests) {
  try {
    run();
    passed += 1;
    console.log(`LULUS: ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`GAGAL: ${name}`);
    console.error(error.stack || error.message);
  }
}

console.log(`\nHasil: ${passed} lulus, ${failed} gagal, ${tests.length} pengujian.`);
if (failed > 0) process.exitCode = 1;
