// pages/team/team.js
const app = getApp()

Page({
  data: {
    teams: [],
    teamIndex: 0,
    selectedTeam: null,
    teamStats: {},
    recentMatches: []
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

  async loadTeamStats(teamName) {
    try {
      const res = await wx.request({
        url: `${app.globalData.apiBaseUrl}/teams/${encodeURIComponent(teamName)}/stats`,
        method: 'GET'
      })
      if (res.data) {
        this.setData({
          teamStats: res.data.stats,
          recentMatches: res.data.recentMatches || []
        })
      }
    } catch (error) {
      // 使用模拟数据
      const mockStats = {
        'Man City': {
          matches: 380, wins: 278, draws: 62, losses: 40,
          winRate: 73, goalsFor: 850, goalsAgainst: 280,
          avgGoalsPerGame: 2.2, avgConceded: 0.7,
          shotsPerGame: 18.5, shotsOnTargetPerGame: 7.2,
          cleanSheets: 145, cleanSheetRate: 38,
          homeWins: 155, homeDraws: 28, homeLosses: 7, homeWinRate: 82,
          awayWins: 123, awayDraws: 34, awayLosses: 33, awayWinRate: 65
        },
        'Arsenal': {
          matches: 380, wins: 259, draws: 75, losses: 46,
          winRate: 68, goalsFor: 780, goalsAgainst: 320,
          avgGoalsPerGame: 2.1, avgConceded: 0.8,
          shotsPerGame: 17.2, shotsOnTargetPerGame: 6.8,
          cleanSheets: 138, cleanSheetRate: 36,
          homeWins: 148, homeDraws: 32, homeLosses: 10, homeWinRate: 78,
          awayWins: 111, awayDraws: 43, awayLosses: 36, awayWinRate: 58
        }
      }

      this.setData({
        teamStats: mockStats[teamName] || {
          matches: 380, wins: 200, draws: 100, losses: 80,
          winRate: 53, goalsFor: 600, goalsAgainst: 350,
          avgGoalsPerGame: 1.6, avgConceded: 0.9,
          shotsPerGame: 15.0, shotsOnTargetPerGame: 5.5,
          cleanSheets: 100, cleanSheetRate: 26,
          homeWins: 120, homeDraws: 50, homeLosses: 20, homeWinRate: 63,
          awayWins: 80, awayDraws: 50, awayLosses: 60, awayWinRate: 42
        },
        recentMatches: [
          { id: 1, opponent: '热刺', isHome: true, goalsFor: 2, goalsAgainst: 1, result: 'W' },
          { id: 2, opponent: '切尔西', isHome: false, goalsFor: 1, goalsAgainst: 1, result: 'D' },
          { id: 3, opponent: '利物浦', isHome: true, goalsFor: 3, goalsAgainst: 0, result: 'W' },
          { id: 4, opponent: '西汉姆', isHome: false, goalsFor: 2, goalsAgainst: 0, result: 'W' },
          { id: 5, opponent: '纽卡斯尔', isHome: true, goalsFor: 1, goalsAgainst: 2, result: 'L' }
        ]
      })
    }
  },

  onTeamChange(e) {
    const index = parseInt(e.detail.value)
    const team = this.data.teams[index]

    this.setData({
      teamIndex: index,
      selectedTeam: team
    })

    if (team) {
      this.loadTeamStats(team.name)
    }
  }
})