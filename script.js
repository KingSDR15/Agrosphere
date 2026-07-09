// STORAGE
        const Storage = {
            get: (k) => JSON.parse(localStorage.getItem(k) || 'null'),
            set: (k, v) => localStorage.setItem(k, JSON.stringify(v))
        };

        // STATE
        let records = [], currentTab = 'all', recognition = null, isRecording = false;

        // INIT
        document.addEventListener('DOMContentLoaded', () => {
            simulateLoading();
            loadData();
            initVoiceRecognition();
            document.getElementById('recDate').valueAsDate = new Date();
        });

        // LOADING
        function simulateLoading() {
            const statuses = ['Initializing AI Engine...', 'Loading Neural Networks...', 'Connecting to Farm Database...', 'Preparing Voice Recognition...', 'Optimizing for Nigerian Agriculture...', 'Welcome to Agrosphere AI'];
            let i = 0;
            const interval = setInterval(() => { if(i < statuses.length) document.getElementById('loaderStatus').textContent = statuses[i++]; }, 400);
            setTimeout(() => { clearInterval(interval); document.getElementById('loader').classList.add('hidden'); document.getElementById('app').classList.add('loaded'); }, 2500);
        }

        // DATA
        function loadData() { records = Storage.get('agro_records') || []; updateDashboard(); loadRecordsTable(); }
        function saveData() { Storage.set('agro_records', records); updateDashboard(); loadRecordsTable(); }

        // NAVIGATION
        function showSection(section) {
            document.querySelectorAll('.section-content').forEach(s => s.classList.add('hidden'));
            document.getElementById(section + 'Section').classList.remove('hidden');
            document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
            event.target.closest('.nav-link').classList.add('active');
            
            const titles = { dashboard: ['Dashboard','AI-powered farm overview'], records: ['Farm Records','Track all farming activities'], crops: ['Crop Health','Monitor crop diseases'], livestock: ['Livestock','Animal health management'], fertilizer: ['Fertilizer Tracker','Application schedules'], finance: ['Profit & Loss','Financial analysis'], reports: ['Reports','Generate farm reports'], settings: ['Settings','Configure AI assistant'] };
            document.getElementById('pageTitle').textContent = titles[section][0];
            document.getElementById('pageSubtitle').textContent = titles[section][1];
            
            if(section === 'dashboard') updateDashboard();
            if(section === 'finance') updateFinance();
            if(section === 'crops') loadCropsList();
            if(section === 'livestock') loadLivestockList();
            if(section === 'fertilizer') loadFertilizerList();
        }

        function switchTab(tab) {
            currentTab = tab;
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            event.target.classList.add('active');
            loadRecordsTable();
        }

        // DASHBOARD
        function updateDashboard() {
            const total = records.length;
            const sickCrops = records.filter(r => r.type === 'crop' && r.health === 'sick').length;
            const sickAnimals = records.filter(r => r.type === 'livestock' && r.health === 'sick').length;
            const totalProfit = records.reduce((sum, r) => sum + ((parseFloat(r.revenue)||0) - (parseFloat(r.expenses)||0)), 0);
            
            document.getElementById('totalRecords').textContent = total;
            document.getElementById('sickCropsCount').textContent = sickCrops;
            document.getElementById('sickAnimalsCount').textContent = sickAnimals;
            document.getElementById('totalProfit').textContent = '₦' + totalProfit.toLocaleString();
            document.getElementById('recordsBadge').textContent = total;
            
            document.getElementById('sickCropsBadge').style.display = sickCrops > 0 ? 'flex' : 'none';
            document.getElementById('sickCropsNum').textContent = sickCrops;
            document.getElementById('sickAnimalsBadge').style.display = sickAnimals > 0 ? 'flex' : 'none';
            document.getElementById('sickAnimalsNum').textContent = sickAnimals;
            
            generateAIRecommendations();
            updateOverviewChart();
        }

        // AI RECOMMENDATIONS
        function generateAIRecommendations() {
            const container = document.getElementById('aiRecommendations');
            const recs = [];
            const sick = records.filter(r => r.health === 'sick');
            const highExp = records.filter(r => (parseFloat(r.expenses)||0) > (parseFloat(r.revenue)||0));
            const noFert = records.filter(r => !r.fertilizer || r.fertilizer.trim() === '');
            
            if(sick.length > 0) {
                const crops = sick.filter(r => r.type === 'crop');
                const animals = sick.filter(r => r.type === 'livestock');
                if(crops.length > 0) recs.push({icon:'seedling', color:'danger', title:'Crop Health Alert', msg:`${crops.length} crop(s) showing disease signs. Inspect immediately.`});
                if(animals.length > 0) recs.push({icon:'heartbeat', color:'danger', title:'Livestock Warning', msg:`${animals.length} animal(s) are sick. Veterinary consultation advised.`});
            }
            if(highExp.length > 0) recs.push({icon:'chart-line', color:'warning', title:'High Expense Alert', msg:`${highExp.length} records show higher expenses than revenue.`});
            if(noFert.length > 3) recs.push({icon:'flask', color:'info', title:'Fertilizer Reminder', msg:'Several records lack fertilizer data. Update for better yields.'});
            
            const totalProfit = records.reduce((sum, r) => sum + ((parseFloat(r.revenue)||0) - (parseFloat(r.expenses)||0)), 0);
            if(totalProfit > 0) recs.push({icon:'trophy', color:'success', title:'Profit Performance', msg:`Excellent! Your farm generated ₦${totalProfit.toLocaleString()} profit.`});
            if(recs.length === 0) recs.push({icon:'check-circle', color:'success', title:'All Systems Good', msg:'Your farm is running smoothly. Keep maintaining records.'});
            
            container.innerHTML = recs.map(r => `
                <div class="message ai" style="margin-bottom:12px;">
                    <div class="avatar" style="background:var(--${r.color})"><i class="fas fa-${r.icon}"></i></div>
                    <div class="message-content" style="border-left:4px solid var(--${r.color})">
                        <strong style="color:var(--${r.color});display:block;margin-bottom:4px;">${r.title}</strong>${r.msg}
                    </div>
                </div>
            `).join('');
        }

        // CHARTS
        function updateOverviewChart() {
            const ctx = document.getElementById('overviewChart');
            if(!ctx) return;
            const crops = records.filter(r => r.type === 'crop').length;
            const livestock = records.filter(r => r.type === 'livestock').length;
            const healthy = records.filter(r => r.health === 'excellent' || r.health === 'good').length;
            const sick = records.filter(r => r.health === 'sick').length;
            
            new Chart(ctx, {
                type: 'doughnut',
                data: { labels: ['Crops','Livestock','Healthy','Needs Attention'], datasets: [{ data: [crops, livestock, healthy, sick], backgroundColor: ['#10b981','#3b82f6','#34d399','#ef4444'], borderWidth: 0 }] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { padding: 20, usePointStyle: true } } } }
            });
        }

        function updateFinance() {
            const ctx = document.getElementById('financeChart');
            if(!ctx) return;
            const profits = records.map(r => (parseFloat(r.revenue)||0) - (parseFloat(r.expenses)||0));
            const labels = records.map(r => `Week ${r.week}`);
            
            new Chart(ctx, {
                type: 'bar',
                data: { labels: labels.length > 0 ? labels : ['No Data'], datasets: [{ label: 'Profit/Loss', data: profits.length > 0 ? profits : [0], backgroundColor: profits.map(p => p >= 0 ? '#10b981' : '#ef4444'), borderRadius: 8 }] },
                options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { callback: v => '₦' + v.toLocaleString() } } } }
            });
            
            const weekly = {};
            records.forEach(r => {
                if(!weekly[r.week]) weekly[r.week] = { revenue: 0, expenses: 0 };
                weekly[r.week].revenue += parseFloat(r.revenue) || 0;
                weekly[r.week].expenses += parseFloat(r.expenses) || 0;
            });
            
            document.getElementById('financeTableBody').innerHTML = Object.entries(weekly).map(([w, d]) => {
                const profit = d.revenue - d.expenses;
                return `<tr><td>Week ${w}</td><td>₦${d.revenue.toLocaleString()}</td><td>₦${d.expenses.toLocaleString()}</td><td style="color:${profit>=0?'#10b981':'#ef4444'}">₦${profit.toLocaleString()}</td><td><span class="badge badge-${profit>=0?'success':'danger'}">${profit>=0?'Profit':'Loss'}</span></td></tr>`;
            }).join('');
        }

        // RECORDS TABLE
        function loadRecordsTable() {
            let filtered = records;
            if(currentTab === 'sick') filtered = records.filter(r => r.health === 'sick');
            if(currentTab === 'fertilizer') filtered = records.filter(r => r.fertilizer && r.fertilizer.trim() !== '');
            
            const tbody = document.getElementById('recordsTableBody');
            const empty = document.getElementById('recordsEmpty');
            
            if(filtered.length === 0) { tbody.innerHTML = ''; empty.classList.remove('hidden'); return; }
            empty.classList.add('hidden');
            
            tbody.innerHTML = filtered.sort((a,b) => new Date(b.date) - new Date(a.date)).map(r => {
                const profit = (parseFloat(r.revenue)||0) - (parseFloat(r.expenses)||0);
                return `<tr>
                    <td>Week ${r.week}</td>
                    <td>${new Date(r.date).toLocaleDateString()}</td>
                    <td><span class="badge badge-${r.type==='crop'?'success':'info'}">${r.type}</span></td>
                    <td>${r.name}</td>
                    <td><span class="badge badge-${r.health==='sick'?'danger':r.health==='excellent'?'success':'warning'}">${r.health}</span></td>
                    <td>${r.fertilizer || '-'}</td>
                    <td style="color:${profit>=0?'#10b981':'#ef4444'}">₦${profit.toLocaleString()}</td>
                    <td>
                        <button class="btn btn-primary btn-sm" onclick="editRecord('${r.id}')" style="padding:8px 12px;margin-right:8px;"><i class="fas fa-edit"></i></button>
                        <button class="btn btn-danger btn-sm" onclick="deleteRecord('${r.id}')" style="padding:8px 12px;"><i class="fas fa-trash"></i></button>
                    </td>
                </tr>`;
            }).join('');
        }

        function loadCropsList() {
            const crops = records.filter(r => r.type === 'crop');
            const container = document.getElementById('cropsList');
            if(crops.length === 0) { container.innerHTML = '<div class="empty-state"><i class="fas fa-seedling"></i><h3>No Crop Records</h3><p>Add records to monitor crop health</p></div>'; return; }
            
            container.innerHTML = crops.map(c => `
                <div class="glass-card" style="margin-bottom:16px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <div><h4>${c.name} ${c.variety ? `(${c.variety})` : ''}</h4><p style="color:#6b7280;font-size:0.9rem;">Week ${c.week} • ${new Date(c.date).toLocaleDateString()}</p></div>
                        <span class="badge badge-${c.health==='sick'?'danger':c.health==='excellent'?'success':'warning'}">${c.health}</span>
                    </div>
                    ${c.disease ? `<p style="margin-top:12px;color:#ef4444;"><i class="fas fa-exclamation-triangle"></i> Issue: ${c.disease}</p>` : ''}
                    ${c.fertilizer ? `<p style="margin-top:8px;color:#059669;"><i class="fas fa-flask"></i> Fertilizer: ${c.fertilizer}</p>` : ''}
                </div>
            `).join('');
        }

        function loadLivestockList() {
            const animals = records.filter(r => r.type === 'livestock');
            const container = document.getElementById('livestockList');
            if(animals.length === 0) { container.innerHTML = '<div class="empty-state"><i class="fas fa-cow"></i><h3>No Livestock Records</h3><p>Add records to monitor animal health</p></div>'; return; }
            
            container.innerHTML = animals.map(a => `
                <div class="glass-card" style="margin-bottom:16px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <div><h4>${a.name} ${a.variety ? `(${a.variety})` : ''}</h4><p style="color:#6b7280;font-size:0.9rem;">Week ${a.week} • ${new Date(a.date).toLocaleDateString()}</p></div>
                        <span class="badge badge-${a.health==='sick'?'danger':a.health==='excellent'?'success':'warning'}">${a.health}</span>
                    </div>
                    ${a.disease ? `<p style="margin-top:12px;color:#ef4444;"><i class="fas fa-exclamation-triangle"></i> Issue: ${a.disease}</p>` : ''}
                    ${a.fertilizer ? `<p style="margin-top:8px;color:#059669;"><i class="fas fa-syringe"></i> Treatment: ${a.fertilizer}</p>` : ''}
                </div>
            `).join('');
        }

        function loadFertilizerList() {
            const withFert = records.filter(r => r.fertilizer && r.fertilizer.trim() !== '');
            const container = document.getElementById('fertilizerList');
            if(withFert.length === 0) { container.innerHTML = '<div class="empty-state"><i class="fas fa-flask"></i><h3>No Fertilizer Records</h3><p>Add records with fertilizer applications</p></div>'; return; }
            
            container.innerHTML = withFert.map(r => `
                <div class="glass-card" style="margin-bottom:16px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <div><h4>${r.fertilizer}</h4><p style="color:#6b7280;font-size:0.9rem;">Applied to ${r.name} • Week ${r.week}</p></div>
                        <span class="badge badge-success">${r.type}</span>
                    </div>
                    <p style="margin-top:8px;color:#6b7280;font-size:0.9rem;"><i class="fas fa-calendar"></i> ${new Date(r.date).toLocaleDateString()}</p>
                </div>
            `).join('');
        }

        // MODAL
        let editingId = null;
        function openRecordModal(id = null) {
            editingId = id;
            const modal = document.getElementById('recordModal');
            if(id) {
                const r = records.find(x => x.id === id);
                document.getElementById('recWeek').value = r.week;
                document.getElementById('recDate').value = r.date;
                document.getElementById('recType').value = r.type;
                document.getElementById('recName').value = r.name;
                document.getElementById('recVariety').value = r.variety || '';
                document.querySelector(`input[name="health"][value="${r.health}"]`).checked = true;
                document.getElementById('recDisease').value = r.disease || '';
                document.getElementById('recFertilizer').value = r.fertilizer || '';
                document.getElementById('recRevenue').value = r.revenue || 0;
                document.getElementById('recExpenses').value = r.expenses || 0;
                document.getElementById('recNotes').value = r.notes || '';
                document.querySelector('.modal-title').textContent = 'Edit Record';
            } else {
                document.getElementById('recordForm').reset();
                document.getElementById('recDate').valueAsDate = new Date();
                document.querySelector('.modal-title').textContent = 'Add Farm Record';
            }
            updateFormFields();
            modal.classList.add('active');
        }

        function closeRecordModal() { document.getElementById('recordModal').classList.remove('active'); editingId = null; }
        function updateFormFields() { document.getElementById('nameLabel').textContent = document.getElementById('recType').value === 'crop' ? 'Crop Name' : 'Animal Type'; }

        function saveRecord() {
            const r = {
                id: editingId || Date.now().toString(),
                week: document.getElementById('recWeek').value,
                date: document.getElementById('recDate').value,
                type: document.getElementById('recType').value,
                name: document.getElementById('recName').value,
                variety: document.getElementById('recVariety').value,
                health: document.querySelector('input[name="health"]:checked').value,
                disease: document.getElementById('recDisease').value,
                fertilizer: document.getElementById('recFertilizer').value,
                revenue: parseFloat(document.getElementById('recRevenue').value) || 0,
                expenses: parseFloat(document.getElementById('recExpenses').value) || 0,
                notes: document.getElementById('recNotes').value
            };
            
            if(editingId) { const i = records.findIndex(x => x.id === editingId); records[i] = r; showToast('Record updated!','success'); }
            else { records.push(r); showToast('Record added!','success'); }
            
            saveData();
            closeRecordModal();
        }

        function editRecord(id) { openRecordModal(id); }
        function deleteRecord(id) { if(confirm('Delete this record?')) { records = records.filter(r => r.id !== id); saveData(); showToast('Record deleted','success'); } }

        function searchRecords() {
            const q = document.getElementById('recordSearch').value.toLowerCase();
            document.querySelectorAll('#recordsTableBody tr').forEach(row => {
                row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
            });
        }

        // EXCEL EXPORT
        function exportToExcel() {
            const wb = XLSX.utils.book_new();
            
            // Weekly Records
            const recordsData = records.map(r => ({
                'Week': r.week, 'Date': r.date, 'Type': r.type, 'Name': r.name, 'Variety/Breed': r.variety,
                'Health': r.health, 'Disease/Issue': r.disease || 'None', 'Fertilizer/Treatment': r.fertilizer || 'None',
                'Revenue (₦)': r.revenue || 0, 'Expenses (₦)': r.expenses || 0, 'Profit/Loss (₦)': (r.revenue||0)-(r.expenses||0),
                'Notes': r.notes || ''
            }));
            
            const ws1 = XLSX.utils.json_to_sheet(recordsData);
            XLSX.utils.book_append_sheet(wb, ws1, 'Weekly Records');
            
            // Sick Crops Report
            const sickCrops = records.filter(r => r.type === 'crop' && r.health === 'sick');
            if(sickCrops.length > 0) {
                const ws2 = XLSX.utils.json_to_sheet(sickCrops.map(r => ({'Crop': r.name, 'Variety': r.variety, 'Week': r.week, 'Date': r.date, 'Issue': r.disease, 'Status': 'Requires Attention'})));
                XLSX.utils.book_append_sheet(wb, ws2, 'Sick Crops');
            }
            
            // Sick Animals Report
            const sickAnimals = records.filter(r => r.type === 'livestock' && r.health === 'sick');
            if(sickAnimals.length > 0) {
                const ws3 = XLSX.utils.json_to_sheet(sickAnimals.map(r => ({'Animal': r.name, 'Breed': r.variety, 'Week': r.week, 'Date': r.date, 'Issue': r.disease, 'Status': 'Requires Attention'})));
                XLSX.utils.book_append_sheet(wb, ws3, 'Sick Animals');
            }
            
            // Fertilizer Log
            const fertRecords = records.filter(r => r.fertilizer && r.fertilizer.trim() !== '');
            if(fertRecords.length > 0) {
                const ws4 = XLSX.utils.json_to_sheet(fertRecords.map(r => ({'Fertilizer/Treatment': r.fertilizer, 'Applied To': r.name, 'Type': r.type, 'Week': r.week, 'Date': r.date})));
                XLSX.utils.book_append_sheet(wb, ws4, 'Fertilizer Log');
            }
            
            // Financial Summary
            const weekly = {};
            records.forEach(r => {
                if(!weekly[r.week]) weekly[r.week] = { revenue: 0, expenses: 0 };
                weekly[r.week].revenue += r.revenue || 0;
                weekly[r.week].expenses += r.expenses || 0;
            });
            const ws5 = XLSX.utils.json_to_sheet(Object.entries(weekly).map(([w, d]) => ({'Week': w, 'Revenue': d.revenue, 'Expenses': d.expenses, 'Profit/Loss': d.revenue - d.expenses})));
            XLSX.utils.book_append_sheet(wb, ws5, 'Financial Summary');
            
            XLSX.writeFile(wb, `Agrosphere_Export_${new Date().toISOString().split('T')[0]}.xlsx`);
            showToast('Excel file exported!','success');
        }

        function generateReport() {
            const type = document.getElementById('reportType').value;
            const range = document.getElementById('reportRange').value;
            showToast(`Generating ${type} report for ${range}...`, 'success');
            setTimeout(exportToExcel, 1000);
        }

        // AI CHAT
        function toggleAI() {
            const panel = document.getElementById('aiPanel');
            panel.classList.toggle('active');
        }

        function sendAIMessage() {
            const input = document.getElementById('aiInput');
            const msg = input.value.trim();
            if(!msg) return;
            
            // Add user message
            const container = document.getElementById('aiMessages');
            container.innerHTML += `<div class="message user"><div class="message-content">${msg}</div></div>`;
            input.value = '';
            container.scrollTop = container.scrollHeight;
            
            // AI Response
            setTimeout(() => {
                const response = generateAIResponse(msg);
                container.innerHTML += `
                    <div class="message ai">
                        <div class="avatar"><i class="fas fa-robot"></i></div>
                        <div class="message-content">${response}</div>
                    </div>
                `;
                container.scrollTop = container.scrollHeight;
                
                // Voice output (if enabled)
                speakResponse(response);
            }, 1000);
        }

        function generateAIResponse(msg) {
            const lower = msg.toLowerCase();
            const sickCrops = records.filter(r => r.type === 'crop' && r.health === 'sick');
            const totalProfit = records.reduce((sum, r) => sum + ((r.revenue||0)-(r.expenses||0)), 0);
            
            if(lower.includes('sick') || lower.includes('disease')) {
                if(sickCrops.length > 0) return `I found ${sickCrops.length} sick crop(s). ${sickCrops.map(c => c.name + ' (' + c.disease + ')').join(', ')}. I recommend immediate inspection and possible fungicide application.`;
                return 'Good news! No sick crops recorded. Maintain regular monitoring.';
            }
            if(lower.includes('profit') || lower.includes('money')) {
                return totalProfit > 0 ? `Your farm has made ₦${totalProfit.toLocaleString()} profit. Great job!` : `Your farm is currently at ₦${Math.abs(totalProfit).toLocaleString()} loss. Review expenses.`;
            }
            if(lower.includes('fertilizer')) {
                const noFert = records.filter(r => !r.fertilizer);
                if(noFert.length > 0) return `${noFert.length} record(s) lack fertilizer data. For maize, apply NPK 20:10:10. For vegetables, use organic manure.`;
                return 'All records have fertilizer data. Keep maintaining proper nutrient management!';
            }
            if(lower.includes('hello') || lower.includes('hi')) return 'Hello! I am Agro AI. Ask me about crop diseases, fertilizer recommendations, profit analysis, or livestock health!';
            if(lower.includes('weather') || lower.includes('rain')) return 'I recommend checking local weather services. For now, ensure proper drainage and consider irrigation if dry season.';
            if(lower.includes('market') || lower.includes('sell')) return 'To maximize profit, sell during off-peak seasons. Store crops properly if prices are low. Consider value-added processing.';
            return 'I understand. Based on your records, I recommend maintaining detailed weekly logs for better farm management. Would you like specific advice on crops, livestock, or finances?';
        }

        // VOICE AI
        function initVoiceRecognition() {
            if('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
                const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
                recognition = new SpeechRecognition();
                recognition.continuous = false;
                recognition.interimResults = false;
                recognition.lang = 'en-US';
                
                recognition.onresult = (e) => {
                    const transcript = e.results[0][0].transcript;
                    document.getElementById('aiInput').value = transcript;
                    sendAIMessage();
                    stopRecording();
                };
                
                recognition.onerror = () => { stopRecording(); showToast('Voice recognition error','error'); };
                recognition.onend = () => stopRecording();
            }
        }

        function toggleVoiceInput() {
            if(!recognition) { showToast('Voice AI not supported in this browser','error'); return; }
            if(isRecording) { recognition.stop(); stopRecording(); }
            else { startRecording(); recognition.start(); }
        }

        function startRecording() {
            isRecording = true;
            document.getElementById('voiceBtn').classList.add('recording');
            document.getElementById('aiInput').placeholder = 'Listening... Speak now';
        }

        function stopRecording() {
            isRecording = false;
            document.getElementById('voiceBtn').classList.remove('recording');
            document.getElementById('aiInput').placeholder = 'Type your question...';
        }

        function speakResponse(text) {
            if('speechSynthesis' in window) {
                // Remove HTML tags for speech
                const cleanText = text.replace(/<[^>]*>/g, '');
                const utterance = new SpeechSynthesisUtterance(cleanText);
                utterance.rate = 0.9;
                utterance.pitch = 1;
                
                // Nigerian language support (when API is connected)
                const lang = document.getElementById('voiceLanguage')?.value || 'en';
                const langMap = { 'en': 'en-US', 'yo': 'en-US', 'ig': 'en-US', 'ha': 'en-US', 'pj': 'en-US' };
                utterance.lang = langMap[lang] || 'en-US';
                
                window.speechSynthesis.speak(utterance);
            }
        }

        // SETTINGS
        function backupData() {
            const data = { records, exportDate: new Date().toISOString(), version: '1.0.0' };
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `agrosphere_backup_${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            showToast('Backup downloaded!','success');
        }

        function restoreData(e) {
            const file = e.target.files[0];
            if(!file) return;
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    if(data.records) { records = data.records; saveData(); showToast('Data restored!','success'); }
                } catch(err) { showToast('Invalid backup file','error'); }
            };
            reader.readAsText(file);
        }

        function clearAllData() {
            if(confirm('WARNING: This will delete ALL data permanently!')) {
                if(confirm('Are you absolutely sure?')) {
                    records = []; localStorage.removeItem('agro_records');
                    saveData(); showToast('All data cleared','success');
                }
            }
        }

        // TOAST
        function showToast(msg, type = 'success') {
            const container = document.getElementById('toastContainer');
            const toast = document.createElement('div');
            toast.className = `toast ${type}`;
            const icons = { success: 'check-circle', error: 'exclamation-circle', warning: 'info-circle' };
            toast.innerHTML = `<i class="fas fa-${icons[type]}"></i><span>${msg}</span>`;
            container.appendChild(toast);
            setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(100%)'; setTimeout(() => toast.remove(), 300); }, 4000);
        }

        // Close modals on outside click
        document.getElementById('recordModal').addEventListener('click', (e) => { if(e.target === e.currentTarget) closeRecordModal(); });