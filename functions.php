<?php
add_action( 'after_setup_theme', function () {
	add_theme_support( 'custom-logo' );
	add_editor_style( 'style.css' );
} );

add_action( 'wp_enqueue_scripts', function () {
	$version = wp_get_theme()->get( 'Version' );
	wp_enqueue_style( 'sofa-saga', get_stylesheet_uri(), array(), $version );
	wp_enqueue_script( 'sofa-saga-film', get_theme_file_uri( 'assets/film.js' ), array(), $version, array( 'strategy' => 'defer' ) );
	wp_add_inline_script( 'sofa-saga-film', 'window.sofaSaga=' . wp_json_encode( array(
		'window' => get_theme_file_uri( 'assets/art/window.webp' ),
		'ride'   => get_theme_file_uri( 'assets/art/ride.webp' ),
		'tall'   => get_theme_file_uri( 'assets/art/ride-tall.webp' ),
	) ) . ';', 'before' );
} );

// Runs before first paint, so the page never flashes from one layout to the other.
add_action( 'wp_head', function () {
	echo "<script>(function(){var off=matchMedia('(prefers-reduced-motion: reduce)').matches;try{off=off||localStorage.getItem('motion')==='off'}catch(e){}off||document.documentElement.classList.add('has-film')})()</script>\n";
}, 1 );

// The banner always covers the screen, so on a phone it is far wider than the viewport.
add_filter( 'render_block_core/cover', function ( $html, $block ) {
	if ( false === strpos( $block['attrs']['className'] ?? '', 'film-stage' ) ) {
		return $html;
	}
	$tags = new WP_HTML_Tag_Processor( $html );
	if ( $tags->next_tag( 'img' ) ) {
		$tags->set_attribute( 'sizes', 'max(100vw, 167vh)' );
		$tags->set_attribute( 'fetchpriority', 'high' );
		$tags->remove_attribute( 'loading' );
	}
	return $tags->get_updated_html();
}, 10, 2 );

// Tells search engines which Shantanu Desai this is.
add_action( 'wp_head', function () {
	if ( ! is_front_page() ) {
		return;
	}
	$person = array(
		'@context' => 'https://schema.org',
		'@type'    => 'Person',
		'name'     => 'Shantanu Desai',
		'url'      => home_url( '/' ),
		'sameAs'   => array(
			'https://linkedin.com/in/shantanuiased',
			'https://github.com/shantanu2704',
			'https://x.com/ShantanuDesai__',
			'https://profiles.wordpress.org/wpshades/',
			'https://www.chess.com/member/shantanudesai',
		),
	);
	echo '<script type="application/ld+json">' . wp_json_encode( $person ) . "</script>\n";
} );

// The page behind the elvish is for people who find it, so search engines skip it.
add_filter( 'wp_robots', function ( $robots ) {
	return is_page( 'margins' ) ? wp_robots_no_robots( $robots ) : $robots;
} );

add_filter( 'body_class', function ( $classes ) {
	if ( is_page() ) {
		$classes[] = 'page-slug-' . get_post_field( 'post_name', get_queried_object_id() );
	}
	return $classes;
} );

// Without a picture of its own, a page shares the crest, which is too small for a large card. Use the painting.
add_filter( 'jetpack_open_graph_tags', function ( $tags ) {
	$image = (array) ( $tags['og:image'] ?? array() );
	if ( $image && false === strpos( (string) reset( $image ), '/crest' ) ) {
		// An image block with a relative address shares as one, and other sites cannot load that.
		foreach ( array( 'og:image', 'twitter:image' ) as $key ) {
			if ( isset( $tags[ $key ] ) ) {
				$tags[ $key ] = array_map( function ( $url ) {
					return preg_match( '#^/[^/]#', (string) $url ) ? home_url( $url ) : $url;
				}, (array) $tags[ $key ] );
			}
		}
		return $tags;
	}
	$share = get_theme_file_uri( 'assets/art/share.jpg' );
	return array_merge( $tags, array(
		'og:image'        => $share,
		'og:image:width'  => 1200,
		'og:image:height' => 630,
		'og:image:alt'    => 'A rider on a winding road at dusk, with a castle and a dragon in the distance',
		'twitter:image'   => $share,
		'twitter:card'    => 'summary_large_image',
	) );
}, 99 );

// Marks the page you are on in the menu. WordPress does this only for links saved with a page ID.
add_filter( 'render_block_core/navigation-link', function ( $html, $block ) {
	$link = untrailingslashit( (string) wp_parse_url( $block['attrs']['url'] ?? '', PHP_URL_PATH ) );
	if ( is_front_page() ) {
		$here = '';
	} elseif ( is_page() || is_home() ) {
		$here = untrailingslashit( (string) wp_parse_url( get_permalink( get_queried_object_id() ), PHP_URL_PATH ) );
	} else {
		return $html;
	}
	$tags = new WP_HTML_Tag_Processor( $html );
	if ( $link === $here && $tags->next_tag( 'a' ) ) {
		$tags->set_attribute( 'aria-current', 'page' );
	}
	return $tags->get_updated_html();
}, 10, 2 );

// WordPress gives the Logbook no main address, and Jetpack describes it with the site tagline.
function sofa_saga_logbook_description() {
	return is_home() && ! is_front_page() ? trim( get_post_field( 'post_excerpt', get_queried_object_id() ) ) : '';
}
add_action( 'wp_head', function () {
	if ( ! is_home() || is_front_page() ) {
		return;
	}
	$url  = get_permalink( get_queried_object_id() );
	$page = (int) get_query_var( 'paged' );
	if ( $page > 1 ) {
		$url = trailingslashit( $url ) . user_trailingslashit( 'page/' . $page, 'paged' );
	}
	echo '<link rel="canonical" href="' . esc_url( $url ) . "\" />\n";
} );
add_filter( 'jetpack_open_graph_tags', function ( $tags ) {
	$text = sofa_saga_logbook_description();
	return $text ? array_merge( $tags, array( 'og:description' => $text ) ) : $tags;
}, 100 );
add_filter( 'jetpack_seo_meta_tags', function ( $meta ) {
	$text = sofa_saga_logbook_description();
	return $text ? array_merge( $meta, array( 'description' => $text ) ) : $meta;
} );

// A post ends with the wax seal. Jetpack adds share buttons at 19 and Like at 30, so the seal goes in first
// and one wrapper closes round all three.
function sofa_saga_is_post_body() {
	return is_singular( 'post' ) && in_the_loop() && is_main_query() && ! doing_filter( 'get_the_excerpt' );
}
add_filter( 'the_content', function ( $html ) {
	return sofa_saga_is_post_body() ? $html . '<div class="entry-end"><div class="entry-seal" aria-hidden="true"></div>' : $html;
}, 18 );
add_filter( 'the_content', function ( $html ) {
	return sofa_saga_is_post_body() ? $html . '</div>' : $html;
}, 99 );

// The comment form asks for less, so it can be shorter.
add_filter( 'comment_form_defaults', function ( $defaults ) {
	$defaults['title_reply']    = 'Argue with me';
	$defaults['title_reply_to'] = 'Reply to %s';
	return $defaults;
} );
add_filter( 'comment_form_default_fields', function ( $fields ) {
	unset( $fields['url'] );
	if ( isset( $fields['cookies'] ) ) {
		$fields['cookies'] = str_replace( 'name, email, and website', 'name and email', $fields['cookies'] );
	}
	return $fields;
} );
