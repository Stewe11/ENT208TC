new Vue({
  el: '#app',
  data: {
    currentPage: 'study',
    idleScreen: false,
    idleTimer: null,
    idleTimeout: 30000, // 30 seconds for demo (real use: 5-10 min)

    // Clock
    currentTime: '',
    clockTimer: null,

    // Camera
    cameraActive: false,
    cameraStream: null,

    // Session
    sessionActive: false,
    sessionPaused: false,
    sessionTime: 0, // seconds
    sessionTimer: null,
    sessionStart: null,

    // Current user
    currentUser: null,

    // Upload status
    uploadStatus: '',

    // Device times
    deviceStartTime: '',

    // Login form
    loginForm: {
      studentId: '',
      name: ''
    },

    // Database (localStorage)
    dbKey: 'focusIslandDB',
  },

  computed: {
    todayRecords() {
      var db = this.getDB();
      var today = this.getTodayStr();
      return db.records.filter(function(r) {
        return r.date === today;
      });
    },

    sortedRecords() {
      return this.todayRecords.slice().sort(function(a, b) {
        return b.duration - a.duration;
      });
    },

    todayTotalTime() {
      var self = this;
      if (!this.currentUser) return 0;
      var records = this.todayRecords.filter(function(r) {
        return r.studentId === self.currentUser.studentId;
      });
      var total = 0;
      records.forEach(function(r) { total += r.duration; });
      return total;
    },

    userSessionCount() {
      var self = this;
      if (!this.currentUser) return 0;
      return this.todayRecords.filter(function(r) {
        return r.studentId === self.currentUser.studentId;
      }).length;
    }
  },

  created() {
    this.deviceStartTime = this.formatTimeForDisplay(new Date());
    this.updateClock();
    this.clockTimer = setInterval(this.updateClock, 1000);
    this.resetIdleTimer();
    this.loadUserFromStorage();
    this.initDB();
  },

  beforeDestroy() {
    clearInterval(this.clockTimer);
    clearTimeout(this.idleTimer);
    this.stopCamera();
  },

  methods: {
    // ---- Clock ----
    updateClock() {
      var now = new Date();
      var h = String(now.getHours()).padStart(2, '0');
      var m = String(now.getMinutes()).padStart(2, '0');
      var s = String(now.getSeconds()).padStart(2, '0');
      this.currentTime = h + ':' + m + ':' + s;
    },

    // ---- Idle / Auto Screen Off ----
    resetIdleTimer() {
      clearTimeout(this.idleTimer);
      if (this.idleScreen) {
        this.idleScreen = false;
      }
      var self = this;
      this.idleTimer = setTimeout(function() {
        self.idleScreen = true;
      }, this.idleTimeout);
    },

    // ---- Page Navigation ----
    switchPage(page) {
      this.currentPage = page;
    },

    // ---- Camera ----
    toggleCamera() {
      if (this.cameraActive) {
        this.stopCamera();
      } else {
        this.startCamera();
      }
    },

    startCamera() {
      var self = this;
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ video: true, audio: false })
          .then(function(stream) {
            self.cameraStream = stream;
            self.cameraActive = true;
            self.$nextTick(function() {
              if (self.$refs.cameraVideo) {
                self.$refs.cameraVideo.srcObject = stream;
              }
            });
          })
          .catch(function(err) {
            console.warn('Camera access denied:', err);
            alert('摄像头访问被拒绝，请允许摄像头权限以使用专注检测功能。');
          });
      } else {
        alert('您的浏览器不支持摄像头功能。');
      }
    },

    stopCamera() {
      if (this.cameraStream) {
        this.cameraStream.getTracks().forEach(function(track) { track.stop(); });
        this.cameraStream = null;
      }
      this.cameraActive = false;
    },

    // ---- Session Timer ----
    startSession() {
      if (!this.currentUser) {
        alert('请先登录您的账号！');
        this.switchPage('user');
        return;
      }
      this.sessionActive = true;
      this.sessionPaused = false;
      this.sessionTime = 0;
      this.sessionStart = new Date();
      this.startTimer();
    },

    pauseSession() {
      this.sessionPaused = true;
      clearInterval(this.sessionTimer);
    },

    resumeSession() {
      this.sessionPaused = false;
      this.startTimer();
    },

    endSession() {
      clearInterval(this.sessionTimer);
      this.sessionActive = false;
      this.sessionPaused = false;

      if (this.sessionTime > 0 && this.currentUser) {
        this.saveSession({
          id: Date.now().toString(),
          studentId: this.currentUser.studentId,
          name: this.currentUser.name,
          duration: this.sessionTime,
          date: this.getTodayStr(),
          startTime: this.sessionStart ? this.formatTimeForDisplay(this.sessionStart) : '',
          endTime: this.formatTimeForDisplay(new Date())
        });
      }

      this.sessionTime = 0;
      this.sessionStart = null;
    },

    startTimer() {
      var self = this;
      this.sessionTimer = setInterval(function() {
        self.sessionTime++;
      }, 1000);
    },

    // ---- Format Time ----
    formatTime(seconds) {
      var h = Math.floor(seconds / 3600);
      var m = Math.floor((seconds % 3600) / 60);
      var s = seconds % 60;
      var parts = [];
      if (h > 0) parts.push(String(h).padStart(2, '0') + 'h');
      parts.push(String(m).padStart(2, '0') + 'm');
      parts.push(String(s).padStart(2, '0') + 's');
      return parts.join(' ');
    },

    formatTimeForDisplay(date) {
      var h = String(date.getHours()).padStart(2, '0');
      var m = String(date.getMinutes()).padStart(2, '0');
      var s = String(date.getSeconds()).padStart(2, '0');
      return h + ':' + m + ':' + s;
    },

    // ---- Database (localStorage) ----
    initDB() {
      if (!localStorage.getItem(this.dbKey)) {
        var today = this.getTodayStr();
        var initData = {
          records: [
            { id: '1', studentId: '2024001', name: '张三', duration: 7200, date: today, startTime: '08:30:00', endTime: '10:30:00' },
            { id: '2', studentId: '2024002', name: '李四', duration: 5400, date: today, startTime: '09:00:00', endTime: '10:30:00' },
            { id: '3', studentId: '2024003', name: '王五', duration: 4500, date: today, startTime: '10:00:00', endTime: '11:15:00' },
            { id: '4', studentId: '2024001', name: '张三', duration: 3600, date: today, startTime: '14:00:00', endTime: '15:00:00' },
            { id: '5', studentId: '2024004', name: '赵六', duration: 9000, date: today, startTime: '07:30:00', endTime: '10:00:00' }
          ],
          users: [],
          deviceLog: {
            startTime: this.getTodayStr() + ' ' + this.deviceStartTime,
            endTime: ''
          }
        };
        localStorage.setItem(this.dbKey, JSON.stringify(initData));
      }
    },

    getDB() {
      try {
        return JSON.parse(localStorage.getItem(this.dbKey)) || { records: [], users: [], deviceLog: {} };
      } catch (e) {
        return { records: [], users: [], deviceLog: {} };
      }
    },

    saveDB(data) {
      localStorage.setItem(this.dbKey, JSON.stringify(data));
    },

    saveSession(record) {
      var db = this.getDB();
      db.records.push(record);
      this.saveDB(db);
    },

    // ---- Login / Logout ----
    handleLogin() {
      if (!this.loginForm.studentId || !this.loginForm.name) {
        alert('请填写学号和姓名！');
        return;
      }
      this.currentUser = {
        studentId: this.loginForm.studentId,
        name: this.loginForm.name
      };
      localStorage.setItem('focusIslandUser', JSON.stringify(this.currentUser));
      this.loginForm.studentId = '';
      this.loginForm.name = '';
    },

    quickLogin(id, name) {
      this.currentUser = { studentId: id, name: name };
      localStorage.setItem('focusIslandUser', JSON.stringify(this.currentUser));
    },

    handleLogout() {
      this.currentUser = null;
      localStorage.removeItem('focusIslandUser');
      // End session if active
      if (this.sessionActive) {
        this.endSession();
      }
    },

    loadUserFromStorage() {
      try {
        var saved = localStorage.getItem('focusIslandUser');
        if (saved) {
          this.currentUser = JSON.parse(saved);
        }
      } catch (e) {
        // ignore
      }
    },

    // ---- Upload Simulation ----
    uploadData() {
      var self = this;
      this.uploadStatus = '上传中...';

      // Simulate HTTP POST to main database
      var db = this.getDB();
      var payload = {
        deviceId: 'FOCUS-DEVICE-001',
        date: this.getTodayStr(),
        records: this.todayRecords,
        deviceLog: db.deviceLog
      };

      console.log('Uploading data to main database:', payload);

      // Simulate network request
      setTimeout(function() {
        self.uploadStatus = '上传成功 ✓';
        setTimeout(function() {
          self.uploadStatus = '';
        }, 3000);
      }, 1500);
    },

    // ---- Helpers ----
    getTodayStr() {
      var now = new Date();
      var y = now.getFullYear();
      var m = String(now.getMonth() + 1).padStart(2, '0');
      var d = String(now.getDate()).padStart(2, '0');
      return y + '-' + m + '-' + d;
    }
  }
});
