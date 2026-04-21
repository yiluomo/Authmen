import Image from "next/image"
import Footer from "../../components/footer/page"
import People from "../../components/people/page"

export default function HomePage() {
  return (
    <>
      <div className="topbanner ">
        <div className="left ">Authenmen</div>
        <div className="flex justify-enently gap-4" >
          <Image
            src="/img/add.svg"
            alt=""
            width={40}   // 必须直接写
            height={40}  // 必须直接写
          />
          <Image
            src="/img/search.svg"
            alt=""
            width={40}   // 必须直接写
            height={40}  // 必须直接写
          />
          <Image
            src="/img/more.svg"
            alt=""
            width={40}   // 必须直接写
            height={40}  // 必须直接写
          />
        </div>
      </div>
      <People />
      <Footer /> 
    </>
  )
}