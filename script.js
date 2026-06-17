// Cloudflare Backend API URL (Worker banane ke baad yahan apna URL dalenge)
const BACKEND_URL = "https://royalevent.monikabhaktinews.workers.dev"; 

const tg = window.Telegram.WebApp;
tg.expand();
tg.ready();

let userId = "12345"; // Testing ke liye default id
let userName = "Trader";

if (tg.initDataUnsafe && tg.initDataUnsafe.user) {
    userId = tg.initDataUnsafe.user.id;
    userName = tg.initDataUnsafe.user.first_name;
}

// 1. Backend se User Balance, Tasks aur Status load karna
async function loadAppData() {
    try {
        const response = await fetch(`${BACKEND_URL}/api/get-user?id=${userId}&name=${encodeURIComponent(userName)}`);
        const data = await response.json();
        
        // UI par Balance update karna
        document.getElementById('user-balance').innerText = parseFloat(data.balance).toFixed(2);
        
        // Dynamic Tasks Render Karna
        renderTasks(data.tasks);
        
        // Dynamic Withdraw Tiers Render Karna
        renderWithdrawTiers(data.withdrawTiers);
        
        // Dynamic Mandatory Channels Render Karna
        renderChannels(data.channels);
        
    } catch (error) {
        console.error("Data load karne me dikkat aayi:", error);
    }
}

// 2. Tasks ko UI par display karna
function renderTasks(tasks) {
    const taskList = document.getElementById('tasks-list');
    taskList.innerHTML = "";
    
    if (tasks.length === 0) {
        taskList.innerHTML = `<p style="text-align:center; color:var(--text-gray);">No tasks available right now.</p>`;
        return;
    }
    
    tasks.forEach(task => {
        const card = document.createElement('div');
        card.className = "card";
        card.innerHTML = `
            <div class="card-info">
                <h4>${task.name}</h4>
                <p>Reward: ₹${task.reward}</p>
            </div>
            <button class="action-btn ${task.completed ? 'claim-btn' : ''}" onclick="handleTaskClick('${task.id}', '${task.link}', ${task.completed})">
                ${task.completed ? 'Completed ✓' : 'Start Task'}
            </button>
        `;
        taskList.appendChild(card);
    });
}

// 3. Task click handle karna aur balance add karna
async function handleTaskClick(taskId, taskLink, isCompleted) {
    if (isCompleted) {
        tg.showAlert("Aapne yeh task pehle hi complete kar liya hai!");
        return;
    }
    
    // User ko channel/website link par bhejna
    tg.openLink(taskLink);
    
    // Backend ko update bhejna ki task check karein
    setTimeout(async () => {
        try {
            const response = await fetch(`${BACKEND_URL}/api/complete-task`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, taskId })
            });
            const result = await response.json();
            
            if (result.success) {
                tg.showAlert(`Task Complete! ₹${result.reward} aapke wallet me add ho gaye hain.`);
                loadAppData(); // Refresh Data
            }
        } catch (e) {
            tg.showAlert("Task verify nahi ho paya, thodi der baad try karein.");
        }
    }, 5000); // 5 seconds ka buffer time verification ke liye
}

// 4. Withdraw Tiers display karna
function renderWithdrawTiers(tiers) {
    const withdrawList = document.getElementById('withdraw-list');
    withdrawList.innerHTML = "";
    
    tiers.forEach(tier => {
        const card = document.createElement('div');
        card.className = "card withdraw-card";
        card.innerHTML = `
            <div class="card-info">
                <h4>${tier.refs_needed} Referrals Require</h4>
                <p>Deposit Reward: ₹${tier.amount}</p>
            </div>
            <button class="action-btn claim-btn" onclick="triggerWithdraw('${tier.amount}', ${tier.refs_needed})">Withdraw</button>
        `;
        withdrawList.appendChild(card);
    });
}

// 5. Channels display karna
function renderChannels(channels) {
    const channelsList = document.getElementById('channels-list');
    channelsList.innerHTML = "";
    
    channels.forEach(ch => {
        const card = document.createElement('div');
        card.className = "card";
        card.innerHTML = `
            <div class="card-info">
                <h4>${ch.name}</h4>
                <p>Official Channel</p>
            </div>
            <button class="action-btn" onclick="tg.openTelegramLink('${ch.link}')">Join</button>
        `;
        channelsList.appendChild(card);
    });
}

// Withdraw Request function
function triggerWithdraw(amount, refs) {
    tg.showConfirm(`Kya aap ₹${amount} ka deposit apni Colour Trading website par withdraw karna chahte hain? (Requires ${refs} refs)`, (confirmed) => {
        if (confirmed) {
            tg.showAlert("Aapka withdraw request submit ho gaya hai! Admin verify karke aapke trading account me deposit credit kar dega.");
        }
    });
}

// Load everything on start
loadAppData();
