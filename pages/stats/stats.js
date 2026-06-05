// pages/stats/stats.js
const app = getApp()

Page({
  data: {
    seasons: ['2023-24', '2022-23', '2021-22', '2020-21', '2019-20', '2018-19', '2017-18', '2016-17', '2015-16', '2014-15'],
    currentSeason: '2023-24',
    standings: [],
    goalStats: [],
    winrateStats: [],
    homeawayStats: []
  },

  onLoad() {
    this.loadStats()
  },

  onPullDownRefresh() {
    this.loadStats().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  selectSeason(e) {
    const season = e.currentTarget.dataset.season
    this.setData({ currentSeason: season })
    this.loadStats()
  },

  async loadStats() {
    const { currentSeason } = this.data

    try {
      const res = await wx.request({
        url: `${app.globalData.apiBaseUrl}/stats`,
        method: 'GET',
        data: { season: currentSeason }
      })

      if (res.data) {
        this.setData({
          standings: res.data.standings,
          goalStats: res.data.goalStats,
          winrateStats: res.data.winrateStats,
          homeawayStats: res.data.homeawayStats
        })
      }
    } catch (error) {
      // 使用模拟数据
      this.setData({
        standings: [
          { team: 'Man City', team_cn: '曼城', played: 38, wins: 28, draws: 7, losses: 3, goalsFor: 96, goalsAgainst: 34, points: 91 },
          { team: 'Arsenal', team_cn: '阿森纳', played: 38, wins: 28, draws: 5, losses: 5, goalsFor: 91, goalsAgainst: 29, points: 89 },
          { team: 'Liverpool', team_cn: '利物浦', played: 38, wins: 24, draws: 10, losses: 4, goalsFor: 86, goalsAgainst: 41, points: 82 },
          { team: 'Aston Villa', team_cn: '阿斯顿维拉', played: 38, wins: 20, draws: 8, losses: 10, goalsFor: 76, goalsAgainst: 61, points: 68 },
          { team: 'Tottenham', team_cn: '热刺', played: 38, wins: 20, draws: 6, losses: 12, goalsFor: 74, goalsAgainst: 61, points: 66 }
        ],
        goalStats: [
          { team: 'Man City', team_cn: '曼城', goals: 96, percentage: 100 },
          { team: 'Arsenal', team_cn: '阿森纳', goals: 91, percentage: 95 },
          { team: 'Liverpool', team_cn: '利物浦', goals: 86, percentage: 90 },
          { team: 'Chelsea', team_cn: '切尔西', goals: 77, percentage: 80 },
          { team: 'Tottenham', team_cn: '热刺', goals: 74, percentage: 77 }
        ],
        winrateStats: [
          { team: 'Man City', team_cn: '曼城', winRate: 74 },
          { team: 'Arsenal', team_cn: '阿森纳', winRate: 74 },
          { team: 'Liverpool', team_cn: '利物浦', winRate: 63 },
          { team: 'Aston Villa', team_cn: '阿斯顿维拉', winRate: 53 },
          { team: 'Tottenham', team_cn: '热刺', winRate: 53 }
        ],
        homeawayStats: [
          { team: 'Man City', team_cn: '曼城', homeWinRate: 84, awayWinRate: 63 },
          { team: 'Arsenal', team_cn: '阿森纳', homeWinRate: 79, awayWinRate: 68 },
          { team: 'Liverpool', team_cn: '利物浦', homeWinRate: 74, awayWinRate: 53 },
          { team: 'Tottenham', team_cn: '热刺', homeWinRate: 58, awayWinRate: 47 }
        ]
      })
    }
  }
})