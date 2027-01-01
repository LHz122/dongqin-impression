<script setup>
import { ref } from 'vue'
import { mutate, authenticated, busy } from '../stores/shop.js'
import { GraduationCap, Store } from 'lucide-vue-next'

const name = ref('')
const password = ref('')
const register = ref(false)

function submit() {
  mutate(
    'auth',
    { action: register.value ? 'register' : 'login', name: name.value, password: password.value },
    authenticated
  )
}

function demo(user) {
  name.value = user
  password.value = user + '123'
  submit()
}
</script>

<template>
  <form class="stack" @submit.prevent="submit">
    <div class="auth-brand">
      <div class="line">
        <img src="/neu.png" alt="东北大学校徽" />
        <span class="brand-wordmark">DONGQIN</span>
      </div>
      <h2>{{ register ? '创建账号' : '登录东秦印象' }}</h2>
    </div>

    <label>
      账号
      <input
        v-model.trim="name"
        placeholder="2–20 位中文、字母或数字"
        required
        minlength="2"
        maxlength="20"
        autocomplete="username"
      />
    </label>

    <label>
      密码
      <input
        type="password"
        v-model="password"
        placeholder="至少 6 位"
        required
        minlength="6"
        maxlength="64"
        :autocomplete="register ? 'new-password' : 'current-password'"
      />
    </label>

    <button class="primary" :disabled="busy">{{ register ? '注册并登录' : '登录' }}</button>

    <button type="button" class="link" style="align-self: center" @click="register = !register">
      {{ register ? '已有账号？去登录' : '还没有账号？立即注册' }}
    </button>

    <template v-if="!register">
      <div class="divider-line">课程演示快捷登录</div>
      <div class="actions">
        <button type="button" class="secondary" @click="demo('student')">
          <GraduationCap :size="17" />学生体验
        </button>
        <button type="button" class="secondary" @click="demo('admin')">
          <Store :size="17" />管理后台
        </button>
      </div>
    </template>
  </form>
</template>
