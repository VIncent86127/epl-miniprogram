// pages/index/index.js
const app = getApp()

Page({
  data: {
    loading: true,
    seasons: ['2026-27', '2025-26', '2024-25'],
    seasonIndex: 0,
    rounds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    nearestMatchDate: '',
    upcomingMatches: [],
    totalMatches: 3800,
    totalSeasons: 10,
    totalTeams: 20,
    accuracy: 68
  },

  onLoad() {
    this.checkLogin()
  },

  onShow() {
    this.loadUpcomingMatches()
  },

  // 检查登录状态
  checkLogin() {
    const token = wx.getStorageSync('token')
    if (!token) {
      wx.redirectTo({
        url: '/pages/login/login'
      })
    }
  },

  // 切换赛季
  onSeasonChange(e) {
    this.setData({ seasonIndex: e.detail.value })
    this.loadUpcomingMatches()
  },

  // 加载最近比赛
  loadUpcomingMatches() {
    this.setData({ loading: true })

    wx.request({
      url: app.globalData.apiBaseUrl + '/api/matches/upcoming',
      header: {
        'Authorization': 'Bearer ' + wx.getStorageSync('token')
      },
      success: (res) => {
        if (res.data.success) {
          this.setData({
            upcomingMatches: res.data.matches || [],
            nearestMatchDate: res.data.date || ''
          })
        }
      },
      complete: () => {
        this.setData({ loading: false })
      }
    })
  },

  // 进入比赛详情
  goToMatchDetail(e) {
    const match = e.currentTarget.dataset.match
    wx.navigateTo({
      url: '/pages/match-detail/match-detail?id=' + match.id
    })
  },

  // 按轮次浏览
  goToRound(e) {
    const round = e.currentTarget.dataset.round
    const season = this.data.seasons[this.data.seasonIndex]
    wx.navigateTo({
      url: `/pages/match/match?season=${season}&round=${round}`
    })
  }
})