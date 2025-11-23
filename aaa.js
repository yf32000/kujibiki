// グローバル変数
let numDraws = 0;
let lotteryTickets = [];
let totalTickets = 0;
let missTickets = 0;

// くじの枚数入力フィールドを生成
function generateLotteryInputs() {
    const numDrawsInput = document.getElementById('numDraws');
    numDraws = parseInt(numDrawsInput.value);
    
    if (isNaN(numDraws) || numDraws < 1 || numDraws > 10) {
        showError('くじ引き回数は1〜10の範囲で入力してください');
        return;
    }
    
    clearError();
    
    const container = document.getElementById('lotteryInputFields');
    container.innerHTML = '';
    
    // X回分の等級判定基準を表示
    // 1等: X回すべて当たり
    // 2等: X-1回当たり
    // ...
    // X等: 1回当たり
    for (let i = 1; i <= numDraws; i++) {
        const div = document.createElement('div');
        div.className = 'lottery-input-row';
        div.style.padding = '5px 0';
        
        const label = document.createElement('span');
        const hitsCount = numDraws - i + 1;
        label.textContent = `${i}等: ${hitsCount}回当たり`;
        label.style.fontSize = '14px';
        label.style.color = '#333';
        
        div.appendChild(label);
        container.appendChild(div);
    }
    
    // はずれの説明を追加
    const missDiv = document.createElement('div');
    missDiv.className = 'lottery-input-row';
    missDiv.style.padding = '5px 0';
    missDiv.innerHTML = '<span style="font-size: 14px; color: #333;">はずれ: 0回当たり</span>';
    container.appendChild(missDiv);
    
    document.getElementById('lotteryInputs').style.display = 'block';
    
    // 当たりくじ入力欄にイベントリスナーを追加（念のため）
    const hitTicketsInput = document.getElementById('totalHitTickets');
    if (hitTicketsInput) {
        hitTicketsInput.addEventListener('input', updateMissTickets);
    }
    
    updateMissTickets();
}

// はずれくじの枚数を更新
function updateMissTickets() {
    const totalTicketsInput = document.getElementById('totalTickets');
    const hitTicketsInput = document.getElementById('totalHitTickets');
    
    const total = parseInt(totalTicketsInput.value) || 0;
    const hitTotal = parseInt(hitTicketsInput.value) || 0;
    
    const miss = total - hitTotal;
    const missSpan = document.getElementById('missTickets');
    if (missSpan) {
        if (miss < 0) {
            missSpan.textContent = `${miss} (エラー: 当たりくじが総数を超えています)`;
            missSpan.style.color = 'red';
        } else {
            missSpan.textContent = miss;
            missSpan.style.color = 'black';
        }
    }
}

// 計算を実行
function calculate() {
    clearError();
    
    const numPeople = parseInt(document.getElementById('numPeople').value);
    
    if (isNaN(numPeople) || numPeople < 1) {
        showError('参加人数は1以上で入力してください');
        return;
    }
    
    // くじの総数を取得
    totalTickets = parseInt(document.getElementById('totalTickets').value);
    
    if (isNaN(totalTickets) || totalTickets < 1) {
        showError('くじの総数は1以上で入力してください');
        return;
    }
    
    // くじの総数が参加人数×引く回数と一致するかチェック
    const requiredTickets = numPeople * numDraws;
    if (totalTickets !== requiredTickets) {
        showError(`警告: くじの総数(${totalTickets})が参加人数×引く回数(${numPeople}×${numDraws}=${requiredTickets})と一致しません。`);
        return;
    }
    
    // 当たりくじの枚数を取得
    const hitTicketsTotal = parseInt(document.getElementById('totalHitTickets').value);
    
    if (isNaN(hitTicketsTotal) || hitTicketsTotal < 0) {
        showError('当たりくじの枚数を正しく入力してください');
        return;
    }
    
    if (hitTicketsTotal > totalTickets) {
        showError('当たりくじの枚数がくじの総数を超えています');
        return;
    }
    
    // はずれくじの枚数を計算
    missTickets = totalTickets - hitTicketsTotal;
    
    // lotteryTicketsは使用しないが、互換性のため空配列を設定
    lotteryTickets = [];
    
    // 確率計算
    const probabilities = calculateProbabilities();
    
    // 結果表示
    displayProbabilities(probabilities);
    
    document.getElementById('results').style.display = 'block';
}

// 各等級の当選確率を計算
function calculateProbabilities() {
    const results = [];
    
    // 各人がどの等級に当たるかを計算
    // 1等: numDraws回すべて当たり
    // 2等: numDraws-1回当たり
    // ...
    // X等: 1回当たり
    // はずれ: 0回当たり
    
    // 各等級の確率を計算
    for (let rank = 1; rank <= numDraws; rank++) {
        const hitsNeeded = numDraws - rank + 1; // この等級に必要な当たり回数
        const prob = calculateRankProbability(hitsNeeded);
        results.push({
            rank: rank,
            name: `${rank}等`,
            hitsNeeded: hitsNeeded,
            probability: prob
        });
    }
    
    // はずれの確率を計算
    const missProb = calculateRankProbability(0);
    results.push({
        rank: numDraws + 1,
        name: 'はずれ',
        hitsNeeded: 0,
        probability: missProb
    });
    
    return results;
}

// 階乗を計算
function factorial(n) {
    if (n <= 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) {
        result *= i;
    }
    return result;
}

// 組み合わせ nCr を計算
function combination(n, r) {
    if (r > n) return 0;
    if (r === 0 || r === n) return 1;
    
    // オーバーフロー対策: nCr = n!/(r!(n-r)!) を分解して計算
    let result = 1;
    for (let i = 0; i < r; i++) {
        result *= (n - i);
        result /= (i + 1);
    }
    return result;
}

// N人が同じくじ箱を共有する場合の各等級の確率を計算（多項超幾何分布）
function calculateRankProbability(hitsNeeded) {
    const numPeople = parseInt(document.getElementById('numPeople').value);
    const hitTicketsTotal = parseInt(document.getElementById('totalHitTickets').value) || 0;
    
    // 1人がX回引いてhitsNeeded回当たる確率（超幾何分布）
    // P(k当たり) = C(当たり数, k) * C(はずれ数, X-k) / C(総数, X)
    
    const k = hitsNeeded; // 当たり回数
    const X = numDraws; // 引く回数
    
    if (k > hitTicketsTotal || (X - k) > missTickets || X > totalTickets) {
        return 0;
    }
    
    // 超幾何分布による確率計算
    const numerator = combination(hitTicketsTotal, k) * combination(missTickets, X - k);
    const denominator = combination(totalTickets, X);
    
    if (denominator === 0) return 0;
    
    const probability = numerator / denominator;
    
    return probability;
}

// 確率テーブルを表示
function displayProbabilities(probabilities) {
    const tbody = document.getElementById('probabilityTableBody');
    tbody.innerHTML = '';
    
    const numPeople = parseInt(document.getElementById('numPeople').value);
    let totalProb = 0;
    
    probabilities.forEach(item => {
        const row = document.createElement('tr');
        
        const nameCell = document.createElement('td');
        nameCell.textContent = item.name;
        if (item.hitsNeeded > 0) {
            nameCell.textContent += ` (${item.hitsNeeded}回当たり)`;
        }
        
        const probCell = document.createElement('td');
        probCell.textContent = (item.probability * 100).toFixed(4) + '%';
        
        const expectedCell = document.createElement('td');
        const expectedPeople = item.probability * numPeople;
        expectedCell.textContent = `${numPeople}人中${expectedPeople.toFixed(2)}人`;
        
        row.appendChild(nameCell);
        row.appendChild(probCell);
        row.appendChild(expectedCell);
        tbody.appendChild(row);
        
        totalProb += item.probability;
    });
    
    // 合計行を追加
    const totalRow = document.createElement('tr');
    totalRow.className = 'highlight';
    totalRow.innerHTML = `
        <td><strong>合計</strong></td>
        <td><strong>${(totalProb * 100).toFixed(4)}%</strong></td>
        <td><strong>${numPeople}人中${numPeople}人</strong></td>
    `;
    tbody.appendChild(totalRow);
}

// エラーメッセージを表示
function showError(message) {
    const errorDiv = document.getElementById('error');
    errorDiv.textContent = message;
}

// エラーメッセージをクリア
function clearError() {
    const errorDiv = document.getElementById('error');
    errorDiv.textContent = '';
}

// シミュレーションを実行
function runSimulation() {
    const numPeople = parseInt(document.getElementById('numPeople').value);
    const resultsContainer = document.getElementById('simulationResults');
    resultsContainer.innerHTML = '';
    
    const simDiv = document.createElement('div');
    simDiv.className = 'simulation-item';
    
    const title = document.createElement('div');
    title.className = 'simulation-title';
    title.textContent = 'シミュレーション結果';
    simDiv.appendChild(title);
    
    // N人分のくじ引きをシミュレート（同じくじ箱を共有）
    const results = simulateAllPeopleDraw(numPeople);
        
        // 視覚的に表示
        const grid = document.createElement('div');
        grid.className = 'person-grid';
        
        results.forEach((hits, index) => {
            const box = document.createElement('div');
            box.className = 'person-box';
            
            let rank, rankName;
            if (hits === numDraws) {
                rank = 1;
                rankName = '1等';
                box.classList.add('rank-1');
            } else if (hits === numDraws - 1) {
                rank = 2;
                rankName = '2等';
                box.classList.add('rank-2');
            } else if (hits === numDraws - 2) {
                rank = 3;
                rankName = '3等';
                box.classList.add('rank-3');
            } else if (hits === 1) {
                rank = numDraws;
                rankName = `${numDraws}等`;
                box.classList.add('rank-4');
            } else if (hits === 0) {
                rank = 'miss';
                rankName = 'はずれ';
                box.classList.add('rank-miss');
            } else {
                rank = numDraws - hits + 1;
                rankName = `${rank}等`;
                box.classList.add('rank-4');
            }
            
            box.textContent = index + 1;
            box.setAttribute('data-tooltip', `${index + 1}番: ${rankName} (${hits}回当たり)`);
            grid.appendChild(box);
        });
        
        simDiv.appendChild(grid);
        
        // 統計情報を表示
        const stats = document.createElement('div');
        stats.className = 'summary-stats';
        
        const rankCounts = {};
        for (let i = 0; i <= numDraws; i++) {
            rankCounts[i] = 0;
        }
        
        results.forEach(hits => {
            rankCounts[hits]++;
        });
        
        let statsHtml = '<strong>結果:</strong> ';
        for (let i = numDraws; i >= 0; i--) {
            if (i === 0) {
                statsHtml += `はずれ: ${rankCounts[i]}人 `;
            } else {
                const rank = numDraws - i + 1;
                statsHtml += `${rank}等: ${rankCounts[i]}人 `;
            }
        }
        
    stats.innerHTML = statsHtml;
    simDiv.appendChild(stats);
    
    resultsContainer.appendChild(simDiv);
}

// N人全員が同じくじ箱を共有して引くシミュレーション
function simulateAllPeopleDraw(numPeople) {
    const hitTicketsTotal = parseInt(document.getElementById('totalHitTickets').value) || 0;
    
    // 1つのくじ箱を作成（当たり/はずれの配列）
    const box = [];
    for (let i = 0; i < hitTicketsTotal; i++) {
        box.push(true); // 当たり
    }
    for (let i = 0; i < missTickets; i++) {
        box.push(false); // はずれ
    }
    
    const results = [];
    
    // N人が順番にくじを引く
    for (let person = 0; person < numPeople; person++) {
        let hits = 0;
        
        // 各人がX回くじを引く
        for (let draw = 0; draw < numDraws; draw++) {
            if (box.length === 0) break; // くじがなくなったら終了
            
            // ランダムにくじを引く
            const index = Math.floor(Math.random() * box.length);
            const isHit = box[index];
            
            if (isHit) {
                hits++;
            }
            
            // 引いたくじを箱から取り除く（次の人は引けない）
            box.splice(index, 1);
        }
        
        results.push(hits);
    }
    
    return results;
}

// 1000回シミュレーションを実行して統計を計算
function run1000Simulation() {
    const numPeople = parseInt(document.getElementById('numPeople').value);
    const resultsContainer = document.getElementById('stats1000Results');
    
    // ローディング表示
    resultsContainer.innerHTML = '<div class="stats-loading">🔄 1000回のシミュレーションを実行中...</div>';
    
    // 非同期で実行（UIをブロックしないため）
    setTimeout(() => {
        // 各等級の出現回数を記録
        const rankData = {};
        for (let i = 0; i <= numDraws; i++) {
            rankData[i] = [];
        }
        
        // 1000回シミュレーション
        for (let sim = 0; sim < 1000; sim++) {
            const results = simulateAllPeopleDraw(numPeople);
            
            // 各等級の出現人数をカウント
            const counts = {};
            for (let i = 0; i <= numDraws; i++) {
                counts[i] = 0;
            }
            
            results.forEach(hits => {
                counts[hits]++;
            });
            
            // データに記録
            for (let i = 0; i <= numDraws; i++) {
                rankData[i].push(counts[i]);
            }
        }
        
        // 統計計算
        displayStatistics(rankData);
    }, 100);
}

// 統計情報を表示
function displayStatistics(rankData) {
    const numPeople = parseInt(document.getElementById('numPeople').value);
    const resultsContainer = document.getElementById('stats1000Results');
    
    // テーブルを作成
    let html = '<table class="stats-table">';
    html += '<thead><tr>';
    html += '<th>結果</th>';
    html += '<th>理論値（期待人数）</th>';
    html += '<th>平均（1000回）</th>';
    html += '<th>分散</th>';
    html += '<th>標準偏差</th>';
    html += '<th>最小値</th>';
    html += '<th>最大値</th>';
    html += '</tr></thead><tbody>';
    
    // 各等級の統計を計算
    for (let hits = numDraws; hits >= 0; hits--) {
        const data = rankData[hits];
        
        // 平均
        const mean = data.reduce((a, b) => a + b, 0) / data.length;
        
        // 分散
        const variance = data.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / data.length;
        
        // 標準偏差
        const stdDev = Math.sqrt(variance);
        
        // 最小値・最大値
        const min = Math.min(...data);
        const max = Math.max(...data);
        
        // 理論値（確率から計算）
        const prob = calculateRankProbability(hits);
        const expected = prob * numPeople;
        
        // 等級名
        let rankName;
        if (hits === 0) {
            rankName = 'はずれ (0回当たり)';
        } else {
            const rank = numDraws - hits + 1;
            rankName = `${rank}等 (${hits}回当たり)`;
        }
        
        html += '<tr>';
        html += `<td>${rankName}</td>`;
        html += `<td>${expected.toFixed(2)}人</td>`;
        html += `<td>${mean.toFixed(2)}人</td>`;
        html += `<td>${variance.toFixed(2)}</td>`;
        html += `<td>±${stdDev.toFixed(2)}人</td>`;
        html += `<td>${min}人</td>`;
        html += `<td>${max}人</td>`;
        html += '</tr>';
    }
    
    html += '</tbody></table>';
    
    // 説明を追加
    html += '<div class="stats-note">';
    html += '<strong>💡 統計情報の見方</strong><br>';
    html += '• <strong>理論値</strong>: 超幾何分布による期待人数（N人が同じくじ箱を共有）<br>';
    html += '• <strong>平均</strong>: 1000回のシミュレーション結果の平均値<br>';
    html += '• <strong>分散</strong>: データのばらつきの程度（値が大きいほどばらつきが大きい）<br>';
    html += '• <strong>標準偏差</strong>: 分散の平方根（平均からのズレの目安）<br>';
    html += '• <strong>最小値/最大値</strong>: 1000回中の最小・最大出現人数';
    html += '</div>';
    
    resultsContainer.innerHTML = html;
}
