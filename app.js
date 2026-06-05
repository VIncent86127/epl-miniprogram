// app.js
App({
  globalData: {
    // 后端API地址
    // 开发测试：直接访问服务器 HTTP
    // 正式上线：需要 HTTPS + 域名
    apiBaseUrl: 'http://43.161.253.166:5000',
    // 数据库中的球队列表
    teams: []
  },

  onLaunch() {
    // 检查登录状态
    this.checkLoginStatus()
  },

  checkLoginStatus() {
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) {
      this.globalData.userInfo = userInfo
    }
  }
})
