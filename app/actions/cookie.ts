"use server"
import { cookies } from 'next/headers'
import { loginCookie } from './loginCookie'


export async function getAuthAdmin() {
    const cookieStore = cookies()
    const auth = cookieStore.get('admin')
    return auth
}

export async function setAuthAdmin(token: string) {
    cookies().set('admin', token, loginCookie)
}

export async function deleteAuthAdmin() {
    cookies().set('admin', 'false' )
}




