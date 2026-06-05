// pages/match/match.js
const app = getApp()

Page({
  data: {
    loading: true,
    matches: [],
    seasons: ['全部赛季', '2023-24', '2022-23', '2021-22', '2020-21', '2019-20', '2018-19', '2017-18', '2016-17', '2015-16', '2014-15'],
    seasonIndex: 0,
    teams: [{ name: '', name_cn: '全部球队' }],
    teamIndex: 0,
    searchText: '',
    page: 1,
    pageSize: 20,
    hasMore: true
  },

  onLoad() {
    this.loadTeams()
    this.loadMatches()
  },

  onPullDownRefresh() {
    this.setData({ page: 1, hasMore: true })
    this.loadMatches().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  async loadTeams() {
    try {
      const res = await wx.request({
        url: `${app.globalData.apiBaseUrl}/teams`,
        method: 'GET'
      })
      if (res.data) {
        this.setData({
          teams: [{ name: '', name_cn: '全部球队' }, ...res.data]
        })
      }
    } catch (error) {
      // 使用本地模拟数据
      this.setData({
        teams: [
          { name: '', name_cn: '全部球队' },
          { name: 'Arsenal', name_cn: '阿森纳' },
          { name: 'Chelsea', name_cn: '切尔西' },
          { name: 'Liverpool', name_cn: '利物浦' },
          { name: 'Man City', name_cn: '曼城' },
          { name: 'Man United', name_cn: '曼联' },
          { name: 'Tottenham', name_cn: '热刺' }
        ]
      })
    }
  },

  async loadMatches(append = false) {
    const { seasonIndex, seasons, teamIndex, teams, page, pageSize } = this.data
    const season = seasonIndex === 0 ? '' : seasons[seasonIndex]
    const team = teamIndex === 0 ? '' : teams[teamIndex].name

    try {
      const res = await wx.request({
        url: `${app.globalData.apiBaseUrl}/matches`,
        method: 'GET',
        data: {
          season,
          team,
          page,
          pageSize
        }
      })

      if (res.data) {
        const newMatches = res.data.matches || res.data
        this.setData({
          matches: append ? [...this.data.matches, ...newMatches] : newMatches,
          hasMore: newMatches.length >= pageSize,
          loading: false
        })
      }
    } catch (error) {
      console.error('加载比赛数据失败:', error)
      // 使用模拟数据
      this.setData({
        matches: [
          { id: 1, season: '2023-24', date: '2024-05-19', home_team: 'Man City', home_team_cn: '曼城', away_team: 'West Ham', away_team_cn: '西汉姆', home_goals: 3, away_goals: 1, result: 'H', home_shots: 18, away_shots: 6, home_shots_on_target: 8, away_shots_on_target: 2, home_corners: 8, away_corners: 3 },
          { id: 2, season: '2023-24', date: '2024-05-19', home_team: 'Arsenal', home_team_cn: '阿森纳', away_team: 'Everton', away_team_cn: '埃弗顿', home_goals: 2, away_goals: 1, result: 'H', home_shots: 15, away_shots: 8, home_shots_on_target: 6, away_shots_on_target: 3, home_corners: 6, away_corners: 4 },
          { id: 3, season: '2023-24', date: '2024-05-15', home_team: 'Tottenham', home_team_cn: '热刺', away_team: 'Man City', away_team_cn: '曼城', home_goals: 0, away_goals: 2, result: 'A', home_shots: 10, away_shots: 16, home_shots_on_target: 4, away_shots_on_target: 7, home_corners: 5, away_corners: 7 }
        ],
        hasMore: false,
        loading: false
      })
    }
  },

  onSeasonChange(e) {
    this.setData({ seasonIndex: e.detail.value, page: 1, hasMore: true })
    this.loadMatches()
  },

  onTeamChange(e) {
    this.setData({ teamIndex: e.detail.value, page: 1, hasMore: true })
    this.loadMatches()
  },

  onSearchInput(e) {
    this.setData({ searchText: e.detail.value })
  },

  onSearch() {
    const { searchText } = this.data
    if (searchText.trim()) {
      // 搜索球队
      const teamIndex = this.data.teams.findIndex(t => 
        t.name_cn.includes(searchText) || t.name.toLowerCase().includes(searchText.toLowerCase())
      )
      if (teamIndex > 0) {
        this.setData({ teamIndex, page: 1, hasMore: true })
        this.loadMatches()
      }
    }
  },

  loadMore() {
    if (this.data.hasMore && !this.data.loading) {
      this.setData({ page: this.data.page + 1 })
      this.loadMatches(true)
    }
  },

  viewDetail(e) {
    const id = e.currentTarget.dataset.id
    // 可以跳转到比赛详情页
    wx.showToast({ title: '比赛详情开发中', icon: 'none' })
  }
})