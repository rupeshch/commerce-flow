import { Link } from 'react-router'
import backpack from '../../assets/backpack.jpg'
import styles from './Hero.module.css'

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.copy}>
        <p className={styles.eyebrow}>The everyday collection</p>
        <h1 id="hero-title">Good things for everyday living.</h1>
        <p className={styles.description}>
          Explore thoughtfully selected essentials, from the things you carry to the things you
          listen to.
        </p>
        <Link className={styles.action} to="/products">
          View collection preview <span aria-hidden="true">→</span>
        </Link>
      </div>
      <div className={styles.art}>
        <img
          src={backpack}
          width="512"
          height="512"
          alt="Sand-coloured commuter backpack, an illustrative design sample"
          fetchPriority="high"
        />
        <span className={styles.caption}>Everyday commuter backpack · Design preview</span>
      </div>
    </section>
  )
}
