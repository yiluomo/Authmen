"use client"
import Image from "next/image"
import { usePathname,useRouter } from 'next/navigation'


export default function People() {
    // const  pathname = usePathname()
    const router = useRouter()
    function toClick() {
        // 跳转到你想去的页面
        router.push('/detail') 
        // 或者跳转到详情页，比如 /detail/123
        // router.push('/detail/' + userId)
    }
    return (
        <>
            <div className="flex items-center w-full h-15  border-l-5 border-[#1682e7] mt-2 p-2 gap-2 " onClick={toClick}>
                <div className="w-10 h-10 bg-blue-500 rounded-full " >

                </div>
                <div className="flex flex-col flex-1">
                    <h1 className="text-lg">user</h1>
                    <p className="text-xs color-gray-500">18592525425</p>
                </div>

                <Image src="/img/arrow.svg" width={30} height={30} alt="detail" />
            </div>
        </>
    )
}