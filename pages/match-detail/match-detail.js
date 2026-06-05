// pages/match-detail/match-detail.js
const app = getApp()

Page({
  data: {
    matchId: '',
    match: {},
    loading: false
  },

  onLoad(options) {
    this.setData({ matchId: options.id })
    this.loadMatchDetail(options.id)
  },

  // 加载比赛详情
  loadMatchDetail(matchId) {
    this.setData({ loading: true })

    wx.request({
      url: app.globalData.apiBaseUrl + '/api/matches/' + matchId,
      header: {
        'Authorization': 'Bearer ' + wx.getStorageSync('token')
      },
      success: (res) => {
        if (res.data.success) {
          this.setData({ match: res.data.match })
        }
      },
      complete: () => {
        this.setData({ loading: false })
      }
    })
  },

  // 调用预测
  predictWithHistory() {
    const match = this.data.match
    wx.navigateTo({
      url: `/pages/predict-result/predict-result?matchId=${this.data.matchId}&homeTeam=${match.homeTeam}&awayTeam=${match.awayTeam}&homeOdds=${match.homeOdds}&drawOdds=${match.drawOdds}&awayOdds=${match.awayOdds}&handicap=${match.handicap}&overUnder=${match.overUnderLine}`
    })
  }
})