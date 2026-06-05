#!/usr/bin/env python3
"""
英超预测小程序后端API
提供比赛数据、球队统计、预测分析、用户认证等接口
"""

from flask import Flask, jsonify, request, g
import sqlite3
import math
import hashlib
import secrets
import requests
from functools import wraps
from datetime import datetime, timedelta
import os

app = Flask(__name__)

# 配置
DB_PATH = '/home/ubuntu/.openclaw/workspace/epl-predictor/epl_database.db'
SECRET_KEY = secrets.token_hex(32)  # 生产环境应从配置文件读取
ODDS_API_KEY = os.environ.get('ODDS_API_KEY', '')  # The Odds API key

# 球队中文名映射
TEAM_CN_MAP = {
    'Arsenal': '阿森纳',
    'Aston Villa': '阿斯顿维拉',
    'Bournemouth': '伯恩茅斯',
    'Brentford': '布伦特福德',
    'Brighton': '布莱顿',
    'Burnley': '伯恩利',
    'Chelsea': '切尔西',
    'Crystal Palace': '水晶宫',
    'Everton': '埃弗顿',
    'Fulham': '富勒姆',
    'Leeds': '利兹联',
    'Leicester': '莱斯特城',
    'Liverpool': '利物浦',
    'Luton': '卢顿',
    'Man City': '曼城',
    'Manchester City': '曼城',
    'Man United': '曼联',
    'Manchester United': '曼联',
    'Newcastle': '纽卡斯尔',
    "Nott'm Forest": '诺丁汉森林',
    'Nottingham Forest': '诺丁汉森林',
    'Norwich': '诺维奇',
    'Southampton': '南安普顿',
    'Tottenham': '热刺',
    'West Brom': '西布朗',
    'West Ham': '西汉姆',
    'Wolves': '狼队',
    'Wolverhampton': '狼队',
    'Watford': '沃特福德',
    'Sheffield United': '谢菲尔德联',
    'Ipswich': '伊普斯维奇',
    'Sunderland': '桑德兰',
    'Middlesbrough': '米德尔斯堡',
    'Hull': '赫尔城',
    'QPR': '女王公园巡游者',
    'Reading': '雷丁',
    'Cardiff': '卡迪夫城',
    'Swansea': '斯旺西',
    'Stoke': '斯托克城',
    'Portsmouth': '朴茨茅斯',
    'Birmingham': '伯明翰',
    'Blackburn': '布莱克本',
    'Wigan': '维冈竞技',
    'Bolton': '博尔顿',
    'Derby': '德比郡'
}


def get_db_connection():
    """获取数据库连接"""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def row_to_dict(row):
    """将sqlite3.Row转换为字典"""
    return dict(row)


# ==================== 用户认证相关 ====================

def token_required(f):
    """认证装饰器"""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization', '').replace('Bearer ', '')
        if not token:
            return jsonify({'success': False, 'message': '缺少认证令牌'}), 401
        
        # 验证token
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT user_id FROM tokens WHERE token = ? AND expires_at > ?', 
                      (token, datetime.now().isoformat()))
        result = cursor.fetchone()
        conn.close()
        
        if not result:
            return jsonify({'success': False, 'message': '无效或过期的令牌'}), 401
        
        g.user_id = result['user_id']
        return f(*args, **kwargs)
    return decorated


@app.route('/api/auth/register', methods=['POST'])
def register():
    """用户注册"""
    data = request.get_json()
    phone = data.get('phone')
    password = data.get('password')
    invite_code = data.get('inviteCode')
    
    if not phone or not password or not invite_code:
        return jsonify({'success': False, 'message': '请填写完整信息'}), 400
    
    # 验证推荐码
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT id, used_count, max_uses FROM invite_codes WHERE code = ? AND is_active = 1', 
                  (invite_code,))
    code_row = cursor.fetchone()
    
    if not code_row:
        conn.close()
        return jsonify({'success': False, 'message': '无效的推荐码'}), 400
    
    if code_row['max_uses'] and code_row['used_count'] >= code_row['max_uses']:
        conn.close()
        return jsonify({'success': False, 'message': '推荐码已失效'}), 400
    
    # 检查用户是否存在
    cursor.execute('SELECT id FROM users WHERE phone = ?', (phone,))
    if cursor.fetchone():
        conn.close()
        return jsonify({'success': False, 'message': '该手机号已注册'}), 400
    
    # 创建用户
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    cursor.execute('INSERT INTO users (phone, password_hash) VALUES (?, ?)', (phone, password_hash))
    user_id = cursor.lastrowid
    
    # 更新推荐码使用次数
    cursor.execute('UPDATE invite_codes SET used_count = used_count + 1 WHERE code = ?', (invite_code,))
    
    conn.commit()
    conn.close()
    
    # 生成token
    token = secrets.token_urlsafe(32)
    expires_at = datetime.now() + timedelta(days=30)
    
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('INSERT INTO tokens (user_id, token, expires_at) VALUES (?, ?, ?)', 
                  (user_id, token, expires_at.isoformat()))
    conn.commit()
    conn.close()
    
    return jsonify({
        'success': True,
        'token': token,
        'userInfo': {'id': user_id, 'phone': phone}
    })


@app.route('/api/auth/login', methods=['POST'])
def login():
    """用户登录"""
    data = request.get_json()
    phone = data.get('phone')
    password = data.get('password')
    
    if not phone or not password:
        return jsonify({'success': False, 'message': '请填写完整信息'}), 400
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    cursor.execute('SELECT id, phone FROM users WHERE phone = ? AND password_hash = ?', 
                  (phone, password_hash))
    user = cursor.fetchone()
    
    if not user:
        conn.close()
        return jsonify({'success': False, 'message': '手机号或密码错误'}), 401
    
    # 生成token
    token = secrets.token_urlsafe(32)
    expires_at = datetime.now() + timedelta(days=30)
    cursor.execute('INSERT INTO tokens (user_id, token, expires_at) VALUES (?, ?, ?)', 
                  (user['id'], token, expires_at.isoformat()))
    conn.commit()
    conn.close()
    
    return jsonify({
        'success': True,
        'token': token,
        'userInfo': {'id': user['id'], 'phone': user['phone']}
    })


@app.route('/api/auth/wechat', methods=['POST'])
def wechat_login():
    """微信授权登录"""
    data = request.get_json()
    nickname = data.get('nickname', '')
    avatar = data.get('avatar', '')
    
    # 注意：实际微信登录需要获取openid，这里简化处理
    # 生产环境需要调用微信API获取openid
    
    openid = secrets.token_urlsafe(16)  # 模拟openid
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # 查找或创建用户
    cursor.execute('SELECT id, openid FROM users WHERE openid = ?', (openid,))
    user = cursor.fetchone()
    
    if not user:
        cursor.execute('INSERT INTO users (openid, nickname, avatar) VALUES (?, ?, ?)', 
                      (openid, nickname, avatar))
        user_id = cursor.lastrowid
    else:
        user_id = user['id']
    
    # 生成token
    token = secrets.token_urlsafe(32)
    expires_at = datetime.now() + timedelta(days=30)
    cursor.execute('INSERT INTO tokens (user_id, token, expires_at) VALUES (?, ?, ?)', 
                  (user_id, token, expires_at.isoformat()))
    conn.commit()
    conn.close()
    
    return jsonify({
        'success': True,
        'token': token,
        'userInfo': {'id': user_id, 'nickname': nickname, 'avatar': avatar}
    })


# ==================== 比赛相关 ====================

@app.route('/api/matches/upcoming', methods=['GET'])
@token_required
def get_upcoming_matches():
    """获取即将到来的比赛（从API或模拟数据）"""
    # 如果有配置ODDS_API_KEY，从The Odds API获取
    # 否则返回模拟数据或历史数据
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # 获取最近赛季的比赛作为示例
    cursor.execute('''
        SELECT DISTINCT season FROM matches 
        ORDER BY season DESC LIMIT 1
    ''')
    season_row = cursor.fetchone()
    latest_season = season_row['season'] if season_row else '2023-24'
    
    # 模拟即将到来的比赛（实际应从API获取）
    cursor.execute('''
        SELECT 
            id, season, date, home_team, away_team,
            home_goals, away_goals, result,
            bet365_home, bet365_draw, bet365_away,
            asian_handicap, ah_home_odds, ah_away_odds,
            over_25, under_25
        FROM matches
        WHERE season = ?
        ORDER BY date DESC
        LIMIT 20
    ''', (latest_season,))
    rows = cursor.fetchall()
    conn.close()
    
    matches = []
    for row in rows:
        matches.append({
            'id': row['id'],
            'season': row['season'],
            'date': row['date'],
            'homeTeam': TEAM_CN_MAP.get(row['home_team'], row['home_team']),
            'homeTeamEn': row['home_team'],
            'awayTeam': TEAM_CN_MAP.get(row['away_team'], row['away_team']),
            'awayTeamEn': row['away_team'],
            'homeOdds': row['bet365_home'],
            'drawOdds': row['bet365_draw'],
            'awayOdds': row['bet365_away'],
            'handicap': row['asian_handicap'],
            'handicapHomeOdds': row['ah_home_odds'],
            'handicapAwayOdds': row['ah_away_odds'],
            'overUnderLine': 2.5,
            'overOdds': row['over_25'],
            'underOdds': row['under_25'],
            'result': row['result'],
            'homeGoals': row['home_goals'],
            'awayGoals': row['away_goals']
        })
    
    return jsonify({
        'success': True,
        'matches': matches,
        'date': datetime.now().strftime('%Y-%m-%d')
    })


@app.route('/api/matches/<int:match_id>', methods=['GET'])
@token_required
def get_match_detail(match_id):
    """获取比赛详情"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT * FROM matches WHERE id = ?
    ''', (match_id,))
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        return jsonify({'success': False, 'message': '比赛不存在'}), 404
    
    match = row_to_dict(row)
    match['homeTeam'] = TEAM_CN_MAP.get(row['home_team'], row['home_team'])
    match['awayTeam'] = TEAM_CN_MAP.get(row['away_team'], row['away_team'])
    match['homeOdds'] = row['bet365_home']
    match['drawOdds'] = row['bet365_draw']
    match['awayOdds'] = row['bet365_away']
    match['handicap'] = row['asian_handicap']
    match['handicapHomeOdds'] = row['ah_home_odds']
    match['handicapAwayOdds'] = row['ah_away_odds']
    match['overUnderLine'] = 2.5
    match['overOdds'] = row['over_25']
    match['underOdds'] = row['under_25']
    
    return jsonify({
        'success': True,
        'match': match
    })


@app.route('/api/predict/similar', methods=['POST'])
@token_required
def find_similar_matches():
    """查找相似的历史比赛"""
    data = request.get_json()
    match_id = data.get('matchId')
    home_odds = data.get('homeOdds')
    draw_odds = data.get('drawOdds')
    away_odds = data.get('awayOdds')
    handicap = data.get('handicap')
    over_under = data.get('overUnder')
    limit = data.get('limit', 10)
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # 计算每场比赛的相似度
    # 使用欧氏距离计算赔率差距
    cursor.execute('''
        SELECT 
            id, season, date, home_team, away_team,
            home_goals, away_goals, result,
            bet365_home, bet365_draw, bet365_away,
            asian_handicap, ah_home_odds, ah_away_odds,
            over_25, under_25,
            home_shots, away_shots, home_corners, away_corners
        FROM matches
        WHERE bet365_home IS NOT NULL
          AND bet365_draw IS NOT NULL
          AND bet365_away IS NOT NULL
    ''')
    all_matches = cursor.fetchall()
    
    similar = []
    for m in all_matches:
        if m['id'] == match_id:
            continue
        
        # 计算赔率距离
        try:
            dist = math.sqrt(
                (float(m['bet365_home']) - home_odds) ** 2 +
                (float(m['bet365_draw']) - draw_odds) ** 2 +
                (float(m['bet365_away']) - away_odds) ** 2
            )
        except (TypeError, ValueError):
            continue
        
        # 计算相似度百分比（假设距离0表示100%相似，距离2表示0%相似）
        similarity = max(0, min(100, round((1 - dist / 2) * 100, 1)))
        
        similar.append({
            'id': m['id'],
            'season': m['season'],
            'date': m['date'],
            'homeTeam': TEAM_CN_MAP.get(m['home_team'], m['home_team']),
            'awayTeam': TEAM_CN_MAP.get(m['away_team'], m['away_team']),
            'homeGoals': m['home_goals'],
            'awayGoals': m['away_goals'],
            'result': m['result'],
            'homeOdds': m['bet365_home'],
            'drawOdds': m['bet365_draw'],
            'awayOdds': m['bet365_away'],
            'handicap': m['asian_handicap'],
            'overUnderLine': 2.5,
            'similarity': similarity,
            'distance': dist
        })
    
    # 按相似度排序，取前limit个
    similar.sort(key=lambda x: x['distance'])
    similar = similar[:limit]
    
    # 计算统计
    win_count = sum(1 for m in similar if m['result'] == 'H')
    draw_count = sum(1 for m in similar if m['result'] == 'D')
    lose_count = sum(1 for m in similar if m['result'] == 'A')
    total = len(similar)
    
    win_percent = round(win_count / total * 100, 1) if total > 0 else 0
    draw_percent = round(draw_count / total * 100, 1) if total > 0 else 0
    lose_percent = round(lose_count / total * 100, 1) if total > 0 else 0
    
    conn.close()
    
    return jsonify({
        'success': True,
        'matches': similar,
        'winPercent': win_percent,
        'drawPercent': draw_percent,
        'losePercent': lose_percent
    })


@app.route('/api/history/<int:match_id>', methods=['GET'])
@token_required
def get_history_detail(match_id):
    """获取历史比赛详情"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT 
            id, season, date, home_team, away_team,
            home_goals, away_goals, result,
            bet365_home, bet365_draw, bet365_away,
            asian_handicap, ah_home_odds, ah_away_odds,
            over_25, under_25,
            home_shots, away_shots,
            home_shots_on_target, away_shots_on_target,
            home_corners, away_corners,
            home_fouls, away_fouls,
            home_yellow, away_yellow,
            home_red, away_red
        FROM matches
        WHERE id = ?
    ''', (match_id,))
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        return jsonify({'success': False, 'message': '比赛不存在'}), 404
    
    match = row_to_dict(row)
    match['homeTeam'] = row['home_team']
    match['awayTeam'] = row['away_team']
    match['homeOdds'] = row['bet365_home']
    match['drawOdds'] = row['bet365_draw']
    match['awayOdds'] = row['bet365_away']
    match['handicap'] = row['asian_handicap']
    match['handicapHomeOdds'] = row['ah_home_odds']
    match['handicapAwayOdds'] = row['ah_away_odds']
    match['overUnderLine'] = 2.5
    match['overOdds'] = row['over_25']
    match['underOdds'] = row['under_25']
    
    return jsonify({
        'success': True,
        'match': match
    })


# ==================== 原有接口 ====================

@app.route('/api/overview', methods=['GET'])
def get_overview():
    """获取数据概览"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('SELECT COUNT(*) as total FROM matches')
    total_matches = cursor.fetchone()['total']
    
    cursor.execute('SELECT COUNT(*) as total FROM teams')
    total_teams = cursor.fetchone()['total']
    
    cursor.execute('SELECT COUNT(DISTINCT season) as total FROM matches')
    total_seasons = cursor.fetchone()['total']
    
    cursor.execute('SELECT SUM(home_goals + away_goals) as total FROM matches')
    total_goals = cursor.fetchone()['total'] or 0
    
    conn.close()
    
    return jsonify({
        'totalMatches': total_matches,
        'totalTeams': total_teams,
        'totalSeasons': total_seasons,
        'totalGoals': total_goals
    })


@app.route('/api/teams', methods=['GET'])
def get_teams():
    """获取所有球队列表"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('SELECT name, name_cn FROM teams ORDER BY name')
    rows = cursor.fetchall()
    
    teams = []
    for row in rows:
        name_cn = row['name_cn'] or TEAM_CN_MAP.get(row['name'], row['name'])
        teams.append({
            'name': row['name'],
            'name_cn': name_cn
        })
    
    conn.close()
    return jsonify(teams)


@app.route('/api/stats', methods=['GET'])
def get_season_stats():
    """获取赛季统计数据"""
    season = request.args.get('season', '2023-24')
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT 
            team, matches_played, wins, draws, losses,
            goals_for, goals_against, points
        FROM team_season_stats
        WHERE season = ?
        ORDER BY points DESC
    ''', (season,))
    rows = cursor.fetchall()
    
    standings = []
    for row in rows:
        standings.append({
            'team': row['team'],
            'team_cn': TEAM_CN_MAP.get(row['team'], row['team']),
            'played': row['matches_played'],
            'wins': row['wins'],
            'draws': row['draws'],
            'losses': row['losses'],
            'goalsFor': row['goals_for'],
            'goalsAgainst': row['goals_against'],
            'points': row['points']
        })
    
    conn.close()
    
    return jsonify({
        'standings': standings
    })


# ==================== 数据库初始化 ====================

def init_db():
    """初始化数据库表"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # 用户表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            phone TEXT UNIQUE,
            password_hash TEXT,
            openid TEXT UNIQUE,
            nickname TEXT,
            avatar TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # 推荐码表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS invite_codes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT UNIQUE NOT NULL,
            max_uses INTEGER,
            used_count INTEGER DEFAULT 0,
            is_active INTEGER DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Token表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS tokens (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            token TEXT NOT NULL,
            expires_at TIMESTAMP NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    ''')
    
    # 插入默认推荐码（如果不存在）
    cursor.execute('INSERT OR IGNORE INTO invite_codes (code, max_uses) VALUES (?, ?)', 
                  ('PREMIER2026', 100))
    
    conn.commit()
    conn.close()
    print("数据库初始化完成")


if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=5000, debug=True)