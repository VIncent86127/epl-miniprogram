// pages/history-detail/history-detail.js
const app = getApp()

Page({
  data: {
    matchId: '',
    match: {},
    homeRecentArray: [],
    awayRecentArray: [],
    h2hArray: [],
    resultClass: '',
    resultText: ''
  },

  onLoad(options) {
    this.setData({ matchId: options.id })
    this.loadMatchDetail(options.id)
  },

  loadMatchDetail(matchId) {
    wx.request({
      url: app.globalData.apiBaseUrl + '/api/history/' + matchId,
      header: {
        'Authorization': 'Bearer ' + wx.getStorageSync('token')
      },
      success: (res) => {
        if (res.data.success) {
          const match = res.data.match
          
          // 解析战绩
          const homeRecent = match.home_recent_5 || ''
          const awayRecent = match.away_recent_5 || ''
          const h2h = match.h2h_recent_5 || ''
          
          // 设置结果样式
          let resultClass = ''
          let resultText = ''
          if (match.result === 'H') {
            resultClass = 'win'
            resultText = '主队获胜'
          } else if (match.result === 'D') {
            resultClass = 'draw'
            resultText = '平局'
          } else if (match.result === 'A') {
            resultClass = 'lose'
            resultText = '客队获胜'
          }

          this.setData({
            match,
            homeRecentArray: homeRecent.split(''),
            awayRecentArray: awayRecent.split(''),
            h2hArray: h2h.split(''),
            resultClass,
            resultText
          })
        }
      }
    })
  }
})