// pages/login/login.js
const app = getApp()

Page({
  data: {
    phone: '',
    password: '',
    inviteCode: '',
    isRegister: false,
    userInfo: null
  },

  onLoad() {
    // 检查是否已登录
    const token = wx.getStorageSync('token')
    if (token) {
      this.redirectToHome()
    }
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value })
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value })
  },

  onInviteCodeInput(e) {
    this.setData({ inviteCode: e.detail.value })
  },

  toggleMode() {
    this.setData({ isRegister: !this.data.isRegister })
  },

  // 微信授权登录
  onGetUserInfo(e) {
    if (e.detail.userInfo) {
      this.setData({ userInfo: e.detail.userInfo })
      // 调用后端登录接口
      this.wechatLogin(e.detail.userInfo)
    } else {
      wx.showToast({
        title: '请授权登录',
        icon: 'none'
      })
    }
  },

  // 微信登录
  wechatLogin(userInfo) {
    wx.showLoading({ title: '登录中...' })
    
    wx.request({
      url: app.globalData.apiBaseUrl + '/api/auth/wechat',
      method: 'POST',
      data: {
        nickname: userInfo.nickName,
        avatar: userInfo.avatarUrl
      },
      success: (res) => {
        wx.hideLoading()
        if (res.data.success) {
          wx.setStorageSync('token', res.data.token)
          wx.setStorageSync('userInfo', res.data.userInfo)
          this.redirectToHome()
        } else {
          wx.showToast({
            title: res.data.message || '登录失败',
            icon: 'none'
          })
        }
      },
      fail: () => {
        wx.hideLoading()
        wx.showToast({
          title: '网络错误',
          icon: 'none'
        })
      }
    })
  },

  // 手机号登录/注册
  onLogin() {
    const { phone, password, inviteCode, isRegister } = this.data
    
    if (!phone) {
      wx.showToast({ title: '请输入手机号', icon: 'none' })
      return
    }
    if (!password) {
      wx.showToast({ title: '请输入密码', icon: 'none' })
      return
    }
    if (isRegister && !inviteCode) {
      wx.showToast({ title: '请输入推荐码', icon: 'none' })
      return
    }

    wx.showLoading({ title: isRegister ? '注册中...' : '登录中...' })

    wx.request({
      url: app.globalData.apiBaseUrl + '/api/auth/' + (isRegister ? 'register' : 'login'),
      method: 'POST',
      data: {
        phone,
        password,
        inviteCode: isRegister ? inviteCode : undefined
      },
      success: (res) => {
        wx.hideLoading()
        if (res.data.success) {
          wx.setStorageSync('token', res.data.token)
          wx.setStorageSync('userInfo', res.data.userInfo)
          this.redirectToHome()
        } else {
          wx.showToast({
            title: res.data.message || (isRegister ? '注册失败' : '登录失败'),
            icon: 'none'
          })
        }
      },
      fail: () => {
        wx.hideLoading()
        wx.showToast({
          title: '网络错误',
          icon: 'none'
        })
      }
    })
  },

  redirectToHome() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  }
})