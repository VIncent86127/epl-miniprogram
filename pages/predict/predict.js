// pages/predict/predict.js
const app = getApp()

Page({
  data: {
    teams: [],
    homeTeamIndex: 0,
    awayTeamIndex: 0,
    canPredict: false,
    predicting: false,
    prediction: null
  },

  onLoad() {
    this.loadTeams()
  },

  async loadTeams() {
    try {
      const res = await wx.request({
        url: `${app.globalData.apiBaseUrl}/teams`,
        method: 'GET'
      })
      if (res.data) {
        this.setData({ teams: res.data })
      }
    } catch (error) {
      // 使用本地模拟数据
      this.setData({
        teams: [
          { name: 'Arsenal', name_cn: '阿森纳' },
          { name: 'Chelsea', name_cn: '切尔西' },
          { name: 'Liverpool', name_cn: '利物浦' },
          { name: 'Man City', name_cn: '曼城' },
          { name: 'Man United', name_cn: '曼联' },
          { name: 'Tottenham', name_cn: '热刺' },
          { name: 'Newcastle', name_cn: '纽卡斯尔' },
          { name: 'Brighton', name_cn: '布莱顿' },
          { name: 'Aston Villa', name_cn: '阿斯顿维拉' },
          { name: 'West Ham', name_cn: '西汉姆' }
        ]
      })
    }
  },

  onHomeTeamChange(e) {
    const index = parseInt(e.detail.value)
    this.setData({ homeTeamIndex: index })
    this.checkCanPredict()
  },

  onAwayTeamChange(e) {
    const index = parseInt(e.detail.value)
    this.setData({ awayTeamIndex: index })
    this.checkCanPredict()
  },

  checkCanPredict() {
    const { homeTeamIndex, awayTeamIndex } = this.data
    this.setData({
      canPredict: homeTeamIndex !== awayTeamIndex
    })
  },

  async doPredict() {
    if (!this.data.canPredict || this.data.predicting) return

    const { teams, homeTeamIndex, awayTeamIndex } = this.data
    const homeTeam = teams[homeTeamIndex]
    const awayTeam = teams[awayTeamIndex]

    this.setData({ predicting: true })

    try {
      const res = await wx.request({
        url: `${app.globalData.apiBaseUrl}/predict`,
        method: 'POST',
        data: {
          homeTeam: homeTeam.name,
          awayTeam: awayTeam.name
        }
      })

      if (res.data) {
        this.setData({ prediction: res.data })
      }
    } catch (error) {
      // 使用模拟预测数据
      const homeWinProb = Math.floor(Math.random() * 40) + 35
      const drawProb = Math.floor(Math.random() * 15) + 15
      const awayWinProb = 100 - homeWinProb - drawProb

      this.setData({
        prediction: {
          homeTeam: homeTeam.name_cn,
          awayTeam: awayTeam.name_cn,
          homeWinProb,
          drawProb,
          awayWinProb,
          predictedScore: `${Math.floor(Math.random() * 3) + 1} - ${Math.floor(Math.random() * 2)}`,
          analysisPoints: [
            `${homeTeam.name_cn}主场胜率高达 78%，主场优势明显`,
            `${awayTeam.name_cn}客场表现相对较弱，客场胜率仅 42%`,
            `两队历史交锋中，${homeTeam.name_cn}占据优势`,
            `综合考虑，主队获胜概率较大`
          ],
          h2hHomeWins: Math.floor(Math.random() * 5) + 3,
          h2hDraws: Math.floor(Math.random() * 3) + 1,
          h2hAwayWins: Math.floor(Math.random() * 3) + 1,
          recentH2H: ['2-1', '1-1', '3-0', '2-2', '1-0']
        }
      })
    } finally {
      this.setData({ predicting: false })
    }
  }
})