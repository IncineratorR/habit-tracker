// Habit Tracker App

class HabitTracker {
    constructor() {
        this.habits = JSON.parse(localStorage.getItem('habits')) || [];
        this.completions = JSON.parse(localStorage.getItem('habit-completions')) || {};
        this.init();
    }

    init() {
        this.updateDateDisplay();
        this.setupForm();
        this.render();
    }

    getToday() {
        return new Date().toISOString().split('T')[0];
    }

    updateDateDisplay() {
        document.getElementById('dateDisplay').textContent = new Date().toLocaleDateString('en-IN', {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
        });
    }

    setupForm() {
        document.getElementById('habitForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('habitInput').value.trim();
            const icon = document.getElementById('habitIcon').value;
            if (!name) return;

            this.habits.push({
                id: Date.now(),
                name,
                icon,
                createdAt: this.getToday(),
            });
            this.save();
            this.render();
            document.getElementById('habitInput').value = '';
        });
    }

    toggleHabit(id) {
        const today = this.getToday();
        const key = `${id}_${today}`;
        this.completions[key] = !this.completions[key];
        this.save();
        this.render();
    }

    deleteHabit(id) {
        if (!confirm('Delete this habit?')) return;
        this.habits = this.habits.filter(h => h.id !== id);
        // Clean up completions
        Object.keys(this.completions).forEach(key => {
            if (key.startsWith(`${id}_`)) delete this.completions[key];
        });
        this.save();
        this.render();
    }

    isCompleted(id, date) {
        return !!this.completions[`${id}_${date}`];
    }

    getStreak(id) {
        let streak = 0;
        const d = new Date();
        while (true) {
            const dateStr = d.toISOString().split('T')[0];
            if (this.isCompleted(id, dateStr)) {
                streak++;
                d.setDate(d.getDate() - 1);
            } else {
                break;
            }
        }
        return streak;
    }

    getBestStreak() {
        let best = 0;
        this.habits.forEach(h => {
            const streak = this.getStreak(h.id);
            if (streak > best) best = streak;
        });
        return best;
    }

    getCurrentStreak() {
        // Overall streak: days where all habits were completed
        if (this.habits.length === 0) return 0;
        let streak = 0;
        const d = new Date();
        while (true) {
            const dateStr = d.toISOString().split('T')[0];
            const allDone = this.habits.every(h => this.isCompleted(h.id, dateStr));
            if (allDone) {
                streak++;
                d.setDate(d.getDate() - 1);
            } else {
                break;
            }
        }
        return streak;
    }

    getDayScore(date) {
        if (this.habits.length === 0) return 0;
        const completed = this.habits.filter(h => this.isCompleted(h.id, date)).length;
        return completed / this.habits.length;
    }

    save() {
        localStorage.setItem('habits', JSON.stringify(this.habits));
        localStorage.setItem('habit-completions', JSON.stringify(this.completions));
    }

    render() {
        this.renderHabits();
        this.renderProgress();
        this.renderWeekly();
        this.renderHeatmap();
        this.renderStreaks();
    }

    renderHabits() {
        const container = document.getElementById('habitsList');
        const today = this.getToday();

        if (this.habits.length === 0) {
            container.innerHTML = '<div class="empty-state">No habits yet. Add your first habit above! 🎯</div>';
            return;
        }

        container.innerHTML = this.habits.map(h => {
            const done = this.isCompleted(h.id, today);
            const streak = this.getStreak(h.id);
            return `
                <div class="habit-item ${done ? 'completed' : ''}">
                    <button class="habit-check" onclick="app.toggleHabit(${h.id})">✓</button>
                    <span class="habit-icon">${h.icon}</span>
                    <div class="habit-info">
                        <div class="habit-name">${h.name}</div>
                        <div class="habit-streak">${streak > 0 ? `🔥 ${streak} day streak` : 'Start your streak!'}</div>
                    </div>
                    <button class="habit-delete" onclick="app.deleteHabit(${h.id})">×</button>
                </div>
            `;
        }).join('');
    }

    renderProgress() {
        const today = this.getToday();
        const total = this.habits.length;
        const completed = this.habits.filter(h => this.isCompleted(h.id, today)).length;
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

        document.getElementById('progressPercent').textContent = `${percent}%`;
        document.getElementById('completedToday').textContent = completed;
        document.getElementById('totalHabits').textContent = total;
        document.getElementById('bestStreak').textContent = this.getBestStreak();

        const circumference = 2 * Math.PI * 52;
        const offset = circumference - (percent / 100) * circumference;
        document.getElementById('progressFill').style.strokeDashoffset = offset;
    }

    renderStreaks() {
        const streak = this.getCurrentStreak();
        document.getElementById('currentStreak').textContent = streak;
    }

    renderWeekly() {
        const container = document.getElementById('weeklyGrid');
        const today = new Date();
        const dayOfWeek = today.getDay();
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - dayOfWeek);

        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        let html = '';

        for (let i = 0; i < 7; i++) {
            const d = new Date(startOfWeek);
            d.setDate(startOfWeek.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            const score = this.getDayScore(dateStr);
            const isToday = dateStr === this.getToday();

            let emoji = '⬜';
            if (score >= 1) emoji = '🟢';
            else if (score >= 0.5) emoji = '🟡';
            else if (score > 0) emoji = '🟠';

            html += `
                <div class="week-day ${isToday ? 'today' : ''}">
                    <div class="week-day-name">${days[i]}</div>
                    <div class="week-day-date">${d.getDate()}</div>
                    <div class="week-day-score">${emoji}</div>
                </div>
            `;
        }

        container.innerHTML = html;
    }

    renderHeatmap() {
        const container = document.getElementById('heatmap');
        let html = '';

        for (let week = 11; week >= 0; week--) {
            for (let day = 0; day < 7; day++) {
                const d = new Date();
                d.setDate(d.getDate() - (week * 7 + (6 - day)));
                const dateStr = d.toISOString().split('T')[0];
                const score = this.getDayScore(dateStr);

                let level = 'l0';
                if (score >= 1) level = 'l4';
                else if (score >= 0.75) level = 'l3';
                else if (score >= 0.5) level = 'l2';
                else if (score > 0) level = 'l1';

                html += `<div class="heatmap-cell ${level}" title="${dateStr}: ${Math.round(score * 100)}%"></div>`;
            }
        }

        container.innerHTML = html;
    }
}

let app;
document.addEventListener('DOMContentLoaded', () => { app = new HabitTracker(); });
