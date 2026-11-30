// Official Bootstrap Icons v1.13.1 (MIT). See public/licenses/bootstrap-icons.txt.
import {bootstrapIcons} from './bootstrapIcons.jsx'

const aliases={info:'info-circle',check:'check-lg','cart-plus':'cart-plus',search:'search',cart:'cart3',account:'person-circle',menu:'list',close:'x-lg',brand:'house-heart',fruit:'basket2',vegetables:'leaf',organic:'flower1',dairy:'cup-straw',image:'image',plus:'plus-lg',minus:'dash-lg'}
export default function StoreIcon({name,size=22,className=''}){
 const icon=aliases[name]
 if(!icon)return null
 return <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 16 16" fill="currentColor" className={'bi bi-'+icon+(className?' '+className:'')}>{bootstrapIcons[icon]}</svg>
}
