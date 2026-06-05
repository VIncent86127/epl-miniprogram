// pages/predict-result/predict-result.js
const app = getApp()

Page({
  data: {
    matchId: '',
    homeTeam: '',
    awayTeam: '',
    homeOdds: '',
    drawOdds: '',
    awayOdds: '',
    handicap: '',
    overUnder: '',
    loading: true,
    similarMatches: [],
    winPercent: 0,
    drawPercent: 0,
    losePercent: 0
  },

  onLoad(options) {
    this.setData({
      matchId: options.matchId,
      homeTeam: decodeURIComponent(options.homeTeam || ''),
      awayTeam: decodeURIComponent(options.awayTeam || ''),
      homeOdds: options.homeOdds,
      drawOdds: options.drawOdds,
      awayOdds: options.awayOdds,
      handicap: options.handicap,
      overUnder: options.overUnder
    })
    this.loadSimilarMatches()
  },

  // 加载相似比赛
  loadSimilarMatches() {
    const { matchId, homeOdds, drawOdds, awayOdds, handicap, overUnder } = this.data

    wx.request({
      url: app.globalData.apiBaseUrl + '/api/predict/similar',
      method: 'POST',
      header: {
        'Authorization': 'Bearer ' + wx.getStorageSync('token')
      },
      data: {
        matchId,
        homeOdds: parseFloat(homeOdds),
        drawOdds: parseFloat(drawOdds),
        awayOdds: parseFloat(awayOdds),
        handicap: handicap ? parseFloat(handicap) : null,
        overUnder: overUnder ? parseFloat(overUnder) : null,
        limit: 10
      },
      success: (res) => {
        if (res.data.success) {
          const matches = res.data.matches || []
          this.setData({
            similarMatches: matches,
            winPercent: res.data.winPercent || 0,
            drawPercent: res.data.drawPercent || 0,
            losePercent: res.data.losePercent || 0
          })
        }
      },
      complete: () => {
        this.setData({ loading: false })
      }
    })
  },

  // 查看历史比赛详情
  viewHistory(e) {
    const match = e.currentTarget.dataset.match
    wx.navigateTo({
      url: '/pages/history-detail/history-detail?id=' + match.id
    })
  }
})